'use client';

import { useEffect, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { getUsageTrend, invalidateUsageCache } from '@/service/api/usageApi';
import type { UsageTrendFilters, UsageTrendResponse } from '@/service/api/usageApi';
import { UsageEmptyState, UsageErrorState } from './UsageShared';
import { formatNumber, formatShortDate, getDaysAgoIsoDate } from './usageUtils';

type TrendWindow = Omit<UsageTrendFilters, 'Product_Id'>;

export function OverviewUsageTrend({
  productId,
  refreshSignal,
}: {
  productId?: string;
  refreshSignal: number;
}) {
  const [window, setWindow] = useState<TrendWindow>({ duration: '30d' });
  const [duration, setDuration] = useState<TrendWindow['duration']>('30d');
  const [startDate, setStartDate] = useState(() => getDaysAgoIsoDate(7));
  const [endDate, setEndDate] = useState(() => getDaysAgoIsoDate(1));
  const [data, setData] = useState<UsageTrendResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getUsageTrend({ ...window, Product_Id: productId })
      .then((result) => {
        if (result.Status !== 'Success' || !Array.isArray(result.Points)) {
          throw new Error('The API returned an invalid usage trend.');
        }
        if (!cancelled) setData(result);
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : 'API request history is unavailable.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productId, window, refreshSignal, retry]);

  const points = data?.Points ?? [];
  const hasSamples = points.some((point) => point.API_Requests != null);
  const dateLabel = (date: string) => formatShortDate(`${date}T12:00:00`);

  return (
    <section aria-label="Usage Trend" className="flex min-w-0 flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm xl:col-span-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Usage Trend</h3>
          <p className="mt-0.5 text-xs text-gray-500">Daily API requests · {data?.Product_Id || 'All monitored products'}</p>
        </div>
        <select
          aria-label="Usage trend date range"
          value={duration}
          onChange={(event) => {
            const next = event.target.value as TrendWindow['duration'];
            setDuration(next);
            if (next !== 'custom') setWindow({ duration: next });
          }}
          className="h-8 rounded-lg border border-gray-200 bg-white px-2 text-xs text-gray-700"
        >
          <option value="7d">Last 7 complete days</option>
          <option value="30d">Last 30 complete days</option>
          <option value="90d">Last 90 complete days</option>
          <option value="custom">Custom date range</option>
        </select>
      </div>

      {duration === 'custom' && (
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setWindow({ duration: 'custom', start_date: startDate, end_date: endDate });
          }}
        >
          <label className="grid gap-1 text-xs text-gray-600">
            From
            <input
              type="date" required value={startDate} max={endDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="h-8 rounded-md border border-gray-200 px-2"
            />
          </label>
          <label className="grid gap-1 text-xs text-gray-600">
            To
            <input
              type="date" required value={endDate} min={startDate} max={getDaysAgoIsoDate(1)}
              onChange={(event) => setEndDate(event.target.value)}
              className="h-8 rounded-md border border-gray-200 px-2"
            />
          </label>
          <Button type="submit" size="sm" className="h-8 bg-[#6222cc] text-white">Apply dates</Button>
        </form>
      )}

      <div className="mt-3 min-h-48">
        {loading ? (
          <div role="status" aria-label="Loading usage trend" className="h-48 animate-pulse rounded-lg bg-gray-50" />
        ) : error ? (
          <UsageErrorState
            title="Usage trend unavailable"
            message={error}
            onRetry={() => {
              invalidateUsageCache('superadmin/UsageTrend/');
              setRetry((value) => value + 1);
            }}
          />
        ) : !hasSamples ? (
          <UsageEmptyState title="No API request samples for this period" />
        ) : (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#e9edf5" vertical={false} />
                <XAxis dataKey="Date" tickFormatter={dateLabel} minTickGap={24} tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip
                  labelFormatter={(value) => dateLabel(String(value))}
                  formatter={(value) => [formatNumber(typeof value === 'number' ? value : null), 'Requests']}
                />
                <Line
                  dataKey="API_Requests"
                  name="API requests"
                  type="linear"
                  connectNulls={false}
                  stroke="#6222cc"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#6222cc' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {!loading && !error && data && (
        <p className="mt-1 text-[11px] text-gray-500">
          {data.Start_Date} to {data.End_Date} · Missing samples appear as gaps.
        </p>
      )}
    </section>
  );
}
