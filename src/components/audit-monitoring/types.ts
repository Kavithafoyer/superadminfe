export interface AuditLogEntry {
  id: string;
  timeDate: string;
  user: string;
  event: string;
  module: string;
  details: string;
  status: 'Success' | 'Blocked';
}

export interface SecurityAlertItem {
  id: string;
  title: string;
  timestamp: string;
  severity: 'High' | 'Medium' | 'Low';
  actionLabel: 'Investigate' | 'Review' | 'View';
  description: string;
  resolved: boolean;
}

export interface SystemHealthService {
  id: string;
  name: string;
  status: 'Healthy' | 'Degraded';
  latency: string;
}

export interface ActivityTrendPoint {
  date: string;
  userActivities: number;
  securityEvents: number;
}

export interface TopUserMetric {
  user: string;
  totalActivities: number;
  lastActivity: string;
}

export interface TopActivityMetric {
  activity: string;
  count: number;
  module: string;
}

export const TENANT_SCOPE_OPTIONS = [
  { id: 'foyer-tech', label: 'Tenant Foyer Technology Pvt. Ltd.' },
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-1',
    timeDate: '03 Dec 2026, 11:24 AM',
    user: 'john@foyertech.com',
    event: 'Login Success',
    module: 'Authentication',
    details: 'Web login from 49.207.12.34',
    status: 'Success',
  },
  {
    id: 'log-2',
    timeDate: '03 Dec 2026, 10:58 AM',
    user: 'priya@foyertech.com',
    event: 'Update Record',
    module: 'Tenant Mgmt',
    details: 'Updated tenant plan (Tenant: EduWorld)',
    status: 'Success',
  },
  {
    id: 'log-3',
    timeDate: '03 Dec 2026, 10:31 AM',
    user: 'admin@foyertech.com',
    event: 'Role Change',
    module: 'Access Control',
    details: 'Assigned "Product Admin" role',
    status: 'Success',
  },
  {
    id: 'log-4',
    timeDate: '03 Dec 2026, 09:47 AM',
    user: 'system',
    event: 'Delete Attempt',
    module: 'Data Protection',
    details: 'Attempt to delete tenant data',
    status: 'Blocked',
  },
  {
    id: 'log-5',
    timeDate: '02 Dec 2026, 06:12 PM',
    user: 'arun@foyertech.com',
    event: 'Export Data',
    module: 'Data Protection',
    details: 'Exported customer billing summary (CSV)',
    status: 'Success',
  },
  {
    id: 'log-6',
    timeDate: '02 Dec 2026, 04:05 PM',
    user: 'admin@foyertech.com',
    event: 'Policy Update',
    module: 'Compliance',
    details: 'Published Information Security Policy v2.0',
    status: 'Success',
  },
];

export const INITIAL_SECURITY_ALERTS: SecurityAlertItem[] = [
  {
    id: 'al-1',
    title: 'Multiple failed login attempts (5)',
    timestamp: '03 Dec 2026, 11:10 AM',
    severity: 'High',
    actionLabel: 'Investigate',
    description: '5 consecutive failed login attempts detected from IP 176.32.91.8 targeting arun@foyertech.com.',
    resolved: false,
  },
  {
    id: 'al-2',
    title: 'Login from new location',
    timestamp: '03 Dec 2026, 10:52 AM',
    severity: 'Medium',
    actionLabel: 'Review',
    description: 'Successful MFA-verified login from Hyderabad, IN on a new Mac/Safari browser.',
    resolved: false,
  },
  {
    id: 'al-3',
    title: 'Unusual data export (Large volume)',
    timestamp: '03 Dec 2026, 09:37 AM',
    severity: 'Medium',
    actionLabel: 'Review',
    description: 'Bulk CSV export of 14,200 tenant records initiated by priya@foyertech.com.',
    resolved: false,
  },
  {
    id: 'al-4',
    title: 'Admin permission changed',
    timestamp: '03 Dec 2026, 09:12 AM',
    severity: 'Low',
    actionLabel: 'View',
    description: 'Role "Product Admin" granted permission to manage API Keys.',
    resolved: false,
  },
];

export const SYSTEM_HEALTH_SERVICES: SystemHealthService[] = [
  { id: 'svc-1', name: 'Application Status', status: 'Healthy', latency: '42 ms' },
  { id: 'svc-2', name: 'Database', status: 'Healthy', latency: '11 ms' },
  { id: 'svc-3', name: 'Background Jobs (Celery)', status: 'Healthy', latency: '18 ms' },
  { id: 'svc-4', name: 'API Services', status: 'Healthy', latency: '36 ms' },
  { id: 'svc-5', name: 'Storage & Backups', status: 'Healthy', latency: '29 ms' },
];

export const ACTIVITY_TRENDS: ActivityTrendPoint[] = [
  { date: '27 Nov', userActivities: 17500, securityEvents: 6800 },
  { date: '28 Nov', userActivities: 19200, securityEvents: 7100 },
  { date: '29 Nov', userActivities: 17100, securityEvents: 6500 },
  { date: '30 Nov', userActivities: 18400, securityEvents: 7400 },
  { date: '01 Dec', userActivities: 19600, securityEvents: 7900 },
  { date: '02 Dec', userActivities: 19900, securityEvents: 7200 },
  { date: '03 Dec', userActivities: 20400, securityEvents: 8100 },
];

export const TOP_USERS: TopUserMetric[] = [
  { user: 'john@foyertech.com', totalActivities: 4826, lastActivity: '03 Dec 2026, 11:24 AM' },
  { user: 'priya@foyertech.com', totalActivities: 3901, lastActivity: '03 Dec 2026, 10:58 AM' },
  { user: 'arun@foyertech.com', totalActivities: 2487, lastActivity: '03 Dec 2026, 09:40 AM' },
  { user: 'admin@foyertech.com', totalActivities: 1965, lastActivity: '03 Dec 2026, 09:12 AM' },
];

export const TOP_ACTIVITIES: TopActivityMetric[] = [
  { activity: 'Login Success', count: 6420, module: 'Authentication' },
  { activity: 'Update Record', count: 3810, module: 'Tenant Mgmt' },
  { activity: 'Role Change', count: 1245, module: 'Access Control' },
  { activity: 'Export Data', count: 842, module: 'Data Protection' },
];
