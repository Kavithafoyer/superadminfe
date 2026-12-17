export type SchedulerTabId =
  | 'system-parameters'
  | 'scheduler-jobs'
  | 'background-workers'
  | 'job-queues'
  | 'job-history'
  | 'failed-jobs'
  | 'job-alerts';

export interface ScheduledJobItem {
  id: string;
  jobName: string;
  jobType: 'System' | 'Notification' | 'Integration' | 'Report' | 'Maintenance';
  schedule: string;
  timeZone: string;
  jobAction: string;
  nextRun: string;
  status: 'Enabled' | 'Disabled';
  enableJob: boolean;
  runAsBackground: boolean;
  retainHistory: boolean;
  maxRetries: number;
}

export interface BackgroundWorkerItem {
  id: string;
  name: string;
  host: string;
  concurrency: number;
  uptime: string;
  status: 'Running' | 'Paused' | 'Stopped';
}

export interface JobQueueItem {
  id: string;
  name: string;
  description: string;
  priority: 'Normal' | 'High' | 'Low';
  concurrency: number;
  pending: number;
  running: number;
  succeeded24h: number;
  failed24h: number;
  status: 'Running' | 'Idle';
  retryAttempts: number;
  retryDelay: string;
  jobTimeout: string;
  deadLetterOnMaxRetry: boolean;
}

export interface JobHistoryItem {
  id: string;
  executedOn: string;
  jobName: string;
  jobType: string;
  queue: string;
  duration: string;
  status: 'Succeeded' | 'Failed' | 'Timed Out';
  records: number;
  retryCount: string;
  errorMessage?: string;
}

export interface FailedJobItem {
  id: string;
  failedOn: string;
  jobName: string;
  jobType: string;
  queue: string;
  attempts: string;
  lastErrorSummary: string;
  status: 'Failed' | 'Retried' | 'Recovered';
  duration: string;
  errorDetail: string;
}

export interface JobAlertItem {
  id: string;
  alertTime: string;
  jobName: string;
  queue: string;
  alertType: 'Failure' | 'Delay' | 'Retry' | 'Queue';
  severity: 'High' | 'Medium' | 'Low';
  message: string;
  status: 'Open' | 'Acknowledged' | 'Resolved';
}

export const TENANT_SCOPE_OPTIONS = [
  { id: 'foyer-tech', label: 'Tenant Foyer Technology Pvt. Ltd.' },
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

export const INITIAL_SCHEDULED_JOBS: ScheduledJobItem[] = [
  {
    id: 'sj-1',
    jobName: 'Daily Data Backup',
    jobType: 'System',
    schedule: '0 2 * * *',
    timeZone: '(GMT+05:30) India (IST)',
    jobAction: 'Run Backup Process',
    nextRun: '04 Dec 2026, 02:00 AM',
    status: 'Enabled',
    enableJob: true,
    runAsBackground: false,
    retainHistory: true,
    maxRetries: 3,
  },
  {
    id: 'sj-2',
    jobName: 'Send Email Notifications',
    jobType: 'Notification',
    schedule: '*/15 * * * *',
    timeZone: '(GMT+05:30) India (IST)',
    jobAction: 'Dispatch Email Queue',
    nextRun: '03 Dec 2026, 11:15 AM',
    status: 'Enabled',
    enableJob: true,
    runAsBackground: true,
    retainHistory: true,
    maxRetries: 3,
  },
  {
    id: 'sj-3',
    jobName: 'Sync WhatsApp Messages',
    jobType: 'Integration',
    schedule: '*/5 * * * *',
    timeZone: '(GMT+05:30) India (IST)',
    jobAction: 'Sync External Webhook',
    nextRun: '03 Dec 2026, 11:05 AM',
    status: 'Enabled',
    enableJob: true,
    runAsBackground: true,
    retainHistory: true,
    maxRetries: 3,
  },
  {
    id: 'sj-4',
    jobName: 'Generate Reports',
    jobType: 'Report',
    schedule: '0 6 * * *',
    timeZone: '(GMT+05:30) India (IST)',
    jobAction: 'Build Scheduled Reports',
    nextRun: '04 Dec 2026, 06:00 AM',
    status: 'Enabled',
    enableJob: true,
    runAsBackground: true,
    retainHistory: true,
    maxRetries: 2,
  },
  {
    id: 'sj-5',
    jobName: 'Purge Expired Data',
    jobType: 'Maintenance',
    schedule: '0 1 * * 0',
    timeZone: '(GMT+05:30) India (IST)',
    jobAction: 'Run Retention Purge',
    nextRun: '07 Dec 2026, 01:00 AM',
    status: 'Disabled',
    enableJob: false,
    runAsBackground: true,
    retainHistory: true,
    maxRetries: 1,
  },
];

export const INITIAL_WORKERS: BackgroundWorkerItem[] = [
  { id: 'w-1', name: 'worker-01', host: 'app-01', concurrency: 4, uptime: '2d 08h 15m', status: 'Running' },
  { id: 'w-2', name: 'worker-02', host: 'app-02', concurrency: 4, uptime: '2d 08h 12m', status: 'Running' },
  { id: 'w-3', name: 'worker-03', host: 'app-03', concurrency: 8, uptime: '1d 19h 47m', status: 'Running' },
  { id: 'w-4', name: 'worker-04', host: 'app-04', concurrency: 4, uptime: '1d 19h 40m', status: 'Running' },
];

export const INITIAL_QUEUES: JobQueueItem[] = [
  {
    id: 'q-1',
    name: 'default',
    description: 'General processing jobs',
    priority: 'Normal',
    concurrency: 4,
    pending: 45,
    running: 2,
    succeeded24h: 1210,
    failed24h: 8,
    status: 'Running',
    retryAttempts: 3,
    retryDelay: '5 Minutes',
    jobTimeout: '30 Minutes',
    deadLetterOnMaxRetry: true,
  },
  {
    id: 'q-2',
    name: 'email',
    description: 'Email & notifications',
    priority: 'High',
    concurrency: 4,
    pending: 18,
    running: 1,
    succeeded24h: 420,
    failed24h: 2,
    status: 'Running',
    retryAttempts: 3,
    retryDelay: '2 Minutes',
    jobTimeout: '15 Minutes',
    deadLetterOnMaxRetry: true,
  },
  {
    id: 'q-3',
    name: 'report',
    description: 'Report generation',
    priority: 'Normal',
    concurrency: 2,
    pending: 112,
    running: 1,
    succeeded24h: 167,
    failed24h: 1,
    status: 'Running',
    retryAttempts: 3,
    retryDelay: '5 Minutes',
    jobTimeout: '30 Minutes',
    deadLetterOnMaxRetry: true,
  },
  {
    id: 'q-4',
    name: 'integration',
    description: 'External API & sync jobs',
    priority: 'High',
    concurrency: 4,
    pending: 76,
    running: 0,
    succeeded24h: 38,
    failed24h: 1,
    status: 'Running',
    retryAttempts: 5,
    retryDelay: '3 Minutes',
    jobTimeout: '20 Minutes',
    deadLetterOnMaxRetry: true,
  },
  {
    id: 'q-5',
    name: 'maintenance',
    description: 'Cleanup & system tasks',
    priority: 'Low',
    concurrency: 1,
    pending: 35,
    running: 0,
    succeeded24h: 7,
    failed24h: 0,
    status: 'Idle',
    retryAttempts: 2,
    retryDelay: '10 Minutes',
    jobTimeout: '60 Minutes',
    deadLetterOnMaxRetry: false,
  },
];

export const INITIAL_JOB_HISTORY: JobHistoryItem[] = [
  { id: 'jh-1', executedOn: '03 Dec 2026, 11:58:24 AM', jobName: 'Daily Data Backup', jobType: 'System', queue: 'default', duration: '00:04:12', status: 'Succeeded', records: 3125, retryCount: '0 of 3' },
  { id: 'jh-2', executedOn: '03 Dec 2026, 11:45:10 AM', jobName: 'Send Email Notifications', jobType: 'Notification', queue: 'email', duration: '00:00:36', status: 'Succeeded', records: 420, retryCount: '0 of 3' },
  { id: 'jh-3', executedOn: '03 Dec 2026, 11:20:37 AM', jobName: 'Sync WhatsApp Messages', jobType: 'Integration', queue: 'integration', duration: '00:01:20', status: 'Failed', records: 0, retryCount: '2 of 3', errorMessage: 'Connection timeout to WhatsApp API (HTTP 504)' },
  { id: 'jh-4', executedOn: '03 Dec 2026, 10:00:00 AM', jobName: 'Generate Reports', jobType: 'Report', queue: 'report', duration: '00:03:45', status: 'Succeeded', records: 167, retryCount: '0 of 3' },
  { id: 'jh-5', executedOn: '03 Dec 2026, 08:00:00 AM', jobName: 'Purge Expired Data', jobType: 'Maintenance', queue: 'maintenance', duration: '00:00:58', status: 'Succeeded', records: 2840, retryCount: '0 of 3' },
  { id: 'jh-6', executedOn: '02 Dec 2026, 11:30:15 PM', jobName: 'Rebuild Search Index', jobType: 'System', queue: 'default', duration: '00:07:10', status: 'Succeeded', records: 12560, retryCount: '0 of 3' },
  { id: 'jh-7', executedOn: '02 Dec 2026, 10:15:00 PM', jobName: 'Import Tenant Data', jobType: 'Integration', queue: 'integration', duration: '00:02:06', status: 'Timed Out', records: 1200, retryCount: '1 of 3', errorMessage: 'Job exceeded 120s worker timeout threshold' },
  { id: 'jh-8', executedOn: '02 Dec 2026, 09:00:00 PM', jobName: 'Clean Temporary Files', jobType: 'Maintenance', queue: 'maintenance', duration: '00:00:48', status: 'Succeeded', records: 5430, retryCount: '0 of 3' },
];

export const INITIAL_FAILED_JOBS: FailedJobItem[] = [
  { id: 'fj-1', failedOn: '03 Dec 2026, 11:20:37 AM', jobName: 'Sync WhatsApp Messages', jobType: 'Integration', queue: 'integration', attempts: '3/3', lastErrorSummary: 'Connection timeout (HTTP 504)', status: 'Failed', duration: '00:01:20', errorDetail: 'Connection timeout to WhatsApp API (HTTP 504). Upstream gateway did not respond within 30s.' },
  { id: 'fj-2', failedOn: '03 Dec 2026, 10:55:14 AM', jobName: 'Generate Reports', jobType: 'Report', queue: 'report', attempts: '3/3', lastErrorSummary: 'Report generation failed', status: 'Failed', duration: '00:02:11', errorDetail: 'PDF renderer exited with out-of-memory exception on dataset > 50k rows.' },
  { id: 'fj-3', failedOn: '03 Dec 2026, 10:15:00 AM', jobName: 'Import Tenant Data', jobType: 'Integration', queue: 'integration', attempts: '2/3', lastErrorSummary: 'Invalid file format (CSV)', status: 'Failed', duration: '00:01:44', errorDetail: 'Invalid file format (CSV). Expected UTF-8 CSV with required columns.' },
  { id: 'fj-4', failedOn: '02 Dec 2026, 11:30:15 PM', jobName: 'Rebuild Search Index', jobType: 'System', queue: 'default', attempts: '3/3', lastErrorSummary: 'Indexing service not available', status: 'Failed', duration: '00:00:52', errorDetail: 'Elasticsearch cluster health returned RED during shard reallocation.' },
  { id: 'fj-5', failedOn: '02 Dec 2026, 09:40:02 PM', jobName: 'Send Email Notifications', jobType: 'Notification', queue: 'email', attempts: '2/3', lastErrorSummary: 'SMTP authentication failed', status: 'Failed', duration: '00:00:19', errorDetail: '535 5.7.8 Authentication credentials invalid for relay host.' },
  { id: 'fj-6', failedOn: '02 Dec 2026, 06:25:11 PM', jobName: 'Purge Expired Data', jobType: 'Maintenance', queue: 'maintenance', attempts: '3/3', lastErrorSummary: 'Database lock timeout', status: 'Failed', duration: '00:03:05', errorDetail: 'Deadlock found when trying to get lock; try restarting transaction.' },
];

export const INITIAL_JOB_ALERTS: JobAlertItem[] = [
  { id: 'ja-1', alertTime: '03 Dec 2026, 11:20:37 AM', jobName: 'Sync WhatsApp Messages', queue: 'integration', alertType: 'Failure', severity: 'High', message: 'Connection timeout (HTTP 504)', status: 'Open' },
  { id: 'ja-2', alertTime: '03 Dec 2026, 10:55:14 AM', jobName: 'Generate Reports', queue: 'report', alertType: 'Delay', severity: 'Medium', message: 'Execution exceeded threshold (5 min)', status: 'Open' },
  { id: 'ja-3', alertTime: '03 Dec 2026, 10:15:00 AM', jobName: 'Import Tenant Data', queue: 'integration', alertType: 'Failure', severity: 'High', message: 'Invalid file format (CSV)', status: 'Acknowledged' },
  { id: 'ja-4', alertTime: '02 Dec 2026, 06:25:11 PM', jobName: 'Purge Expired Data', queue: 'maintenance', alertType: 'Retry', severity: 'Medium', message: 'Retry attempt 2 of 3', status: 'Resolved' },
  { id: 'ja-5', alertTime: '02 Dec 2026, 09:40:02 PM', jobName: 'Send Email Notifications', queue: 'email', alertType: 'Failure', severity: 'High', message: 'SMTP authentication failed', status: 'Resolved' },
];
