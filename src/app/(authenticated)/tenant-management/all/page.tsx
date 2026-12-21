'use client';

import React from 'react';
import { TenantSettingsScreen } from '@/components/tenant-settings/TenantSettingsScreen';

export default function TenantsAllPage() {
  return (
    <div className="w-full">
      <TenantSettingsScreen apiMode="tenant-management" addPath="/tenant-management/create" />
    </div>
  );
}
