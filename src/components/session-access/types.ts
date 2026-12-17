export interface TrustedDevice {
  id: string;
  name: string;
  os: string;
  owner: string;
  lastSeen: string;
}

export interface IpAllowlistEntry {
  id: string;
  label: string;
  cidr: string;
  addedAt: string;
}

export interface ActiveSessionItem {
  id: string;
  user: string;
  device: string;
  platform: 'windows' | 'android' | 'mac' | 'ios';
  ipAddress: string;
  loginTime: string;
  lastActivity: string;
}

export interface SessionAccessConfig {
  sessionManagement: {
    inactivityTimeout: string;
    absoluteTimeout: string;
    idleWarning: string;
    showCountdown: boolean;
    autoLogoutOnTimeout: boolean;
    invalidateOnPasswordChange: boolean;
  };
  concurrentAccess: {
    maxConcurrentSessions: string;
    loginStrategy: string;
    allowAdminOverride: boolean;
    terminateOldestAutomatically: boolean;
  };
  deviceLocation: {
    restrictTrustedDevices: boolean;
    enforceIpAllowlist: boolean;
    blockHighRiskLocations: boolean;
    requireReauthNewDevice: boolean;
    trustedDevices: TrustedDevice[];
    ipAllowlist: IpAllowlistEntry[];
  };
  accountAccess: {
    lockAfterFailedAttempts: boolean;
    requireReauthSensitive: boolean;
    forceLogoutRoleChange: boolean;
    disableInactiveUsers: boolean;
    maxFailedAttempts: number;
    accountLockDuration: string;
  };
}

export const TENANT_SCOPE_OPTIONS = [
  { id: 'foyer-tech', label: 'Tenant Foyer Technology Pvt. Ltd.' },
  { id: 'global', label: 'All Tenants (Global Default)' },
  { id: 'pegatto-it', label: 'Pegatto IT Solutions' },
  { id: 'acme-corp', label: 'Acme Enterprise Corp.' },
];

export const INITIAL_ACTIVE_SESSIONS: ActiveSessionItem[] = [
  {
    id: 'sess-1',
    user: 'john@foyertech.com',
    device: 'Windows / Chrome',
    platform: 'windows',
    ipAddress: '49.207.12.34',
    loginTime: '03 Dec 2026, 10:15 AM',
    lastActivity: '03 Dec 2026, 11:20 AM',
  },
  {
    id: 'sess-2',
    user: 'priya@foyertech.com',
    device: 'Android / Chrome',
    platform: 'android',
    ipAddress: '49.207.18.92',
    loginTime: '03 Dec 2026, 09:42 AM',
    lastActivity: '03 Dec 2026, 11:18 AM',
  },
  {
    id: 'sess-3',
    user: 'rakesh@foyertech.com',
    device: 'Mac / Safari',
    platform: 'mac',
    ipAddress: '103.87.56.21',
    loginTime: '03 Dec 2026, 08:50 AM',
    lastActivity: '03 Dec 2026, 11:10 AM',
  },
  {
    id: 'sess-4',
    user: 'divya@foyertech.com',
    device: 'Windows / Edge',
    platform: 'windows',
    ipAddress: '122.164.33.9',
    loginTime: '03 Dec 2026, 08:15 AM',
    lastActivity: '03 Dec 2026, 10:55 AM',
  },
];

export const DEFAULT_SESSION_ACCESS_CONFIG: SessionAccessConfig = {
  sessionManagement: {
    inactivityTimeout: '30 Minutes',
    absoluteTimeout: '8 Hours',
    idleWarning: '5 Minutes Before Timeout',
    showCountdown: true,
    autoLogoutOnTimeout: true,
    invalidateOnPasswordChange: true,
  },
  concurrentAccess: {
    maxConcurrentSessions: '1 (Single Session)',
    loginStrategy: 'Block New Login',
    allowAdminOverride: true,
    terminateOldestAutomatically: false,
  },
  deviceLocation: {
    restrictTrustedDevices: true,
    enforceIpAllowlist: true,
    blockHighRiskLocations: false,
    requireReauthNewDevice: false,
    trustedDevices: [
      {
        id: 'dev-1',
        name: 'Foyer-HQ-Workstation-04',
        os: 'Windows 11 / Chrome',
        owner: 'john@foyertech.com',
        lastSeen: '03 Dec 2026, 11:20 AM',
      },
      {
        id: 'dev-2',
        name: 'Pixel 8 Pro (MDM Enrolled)',
        os: 'Android 15 / Chrome',
        owner: 'priya@foyertech.com',
        lastSeen: '03 Dec 2026, 11:18 AM',
      },
    ],
    ipAllowlist: [
      {
        id: 'ip-1',
        label: 'Bengaluru Corporate HQ',
        cidr: '49.207.12.0/24',
        addedAt: '2026-11-15',
      },
      {
        id: 'ip-2',
        label: 'Chennai Branch VPN',
        cidr: '103.87.56.0/24',
        addedAt: '2026-11-20',
      },
    ],
  },
  accountAccess: {
    lockAfterFailedAttempts: true,
    requireReauthSensitive: true,
    forceLogoutRoleChange: true,
    disableInactiveUsers: false,
    maxFailedAttempts: 5,
    accountLockDuration: '15 Minutes',
  },
};
