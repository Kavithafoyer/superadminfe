/**
 * Shared formatting, badge styling, color palette, and CSV export helpers
 * for the SuperAdmin Usage Analytics module.
 */

export const PRODUCT_CHART_COLORS = [
  '#6222cc',
  '#2563eb',
  '#059669',
  '#d97706',
  '#db2777',
  '#0891b2',
  '#7c3aed',
  '#4f46e5',
];

export function formatNumber(value: number | null | undefined, fallback = 'N/A'): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return fallback;
  }
  return new Intl.NumberFormat('en-IN').format(value);
}

export function formatCompactNumber(value: number | null | undefined, fallback = 'N/A'): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return fallback;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2).replace(/\.?0+$/, '')} M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.?0+$/, '')} K`;
  }
  return formatNumber(value, fallback);
}

export function formatStorageGb(gb: number | null | undefined, fallback = 'N/A'): string {
  if (gb === null || gb === undefined || Number.isNaN(gb)) {
    return fallback;
  }
  if (gb >= 1024) {
    return `${(gb / 1024).toFixed(2).replace(/\.?0+$/, '')} TB`;
  }
  return `${formatNumber(gb)} GB`;
}

export function formatPercent(value: number | null | undefined, fallback = 'N/A'): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return fallback;
  }
  return `${Number(value).toFixed(2).replace(/\.?0+$/, '')}%`;
}

export function formatMs(value: number | null | undefined, fallback = 'N/A'): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return fallback;
  }
  const numeric = Number(value);
  if (numeric >= 1000) {
    return `${(numeric / 1000).toFixed(2).replace(/\.?0+$/, '')} s`;
  }
  return `${numeric.toFixed(2).replace(/\.?0+$/, '')} ms`;
}

export function formatDateTime(value: string | null | undefined, fallback = 'No activity'): string {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return String(value);
  }
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function getDaysAgoIsoDate(days: number): string {
  const target = new Date(Date.now() - days * 86_400_000);
  const offsetMs = target.getTimezoneOffset() * 60_000;
  return new Date(target.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function formatApiWindowLabel(
  duration: string,
  startDate?: string,
  endDate?: string
): string {
  if (duration === 'custom' && startDate && endDate) {
    return `${startDate} to ${endDate}`;
  }
  return duration;
}

export function getMonitoringBadgeClass(status: string | null | undefined): string {
  const normalized = (status || '').toLowerCase();
  if (normalized === 'available' || normalized === 'recent_data' || normalized === 'up') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (normalized === 'partial_data' || normalized === 'stale_data') {
    return 'bg-amber-50 text-amber-700 border-amber-200';
  }
  if (normalized === 'unavailable' || normalized === 'no_data' || normalized === 'down') {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  return 'bg-slate-100 text-slate-600 border-slate-200';
}

export function formatMonitoringLabel(status: string | null | undefined): string {
  if (!status) return 'Unknown';
  return status.replace(/_/g, ' ');
}

export function getProgressColorClass(percent: number | null | undefined): string {
  if (percent === null || percent === undefined || Number.isNaN(percent)) {
    return 'bg-slate-300';
  }
  if (percent >= 85) return 'bg-rose-500';
  if (percent >= 65) return 'bg-amber-500';
  return 'bg-[#6222cc]';
}

/**
 * Generates and downloads a UTF-8 CSV file from arbitrary tabular data.
 */
export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  const escapeCell = (cell: string | number | boolean | null | undefined) => {
    const str = cell === null || cell === undefined ? '' : String(cell);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
