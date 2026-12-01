'use client';

import React from 'react';
import { TenantUsageLimitsScreen } from '@/components/tenants/TenantUsageLimitsScreen';

export default function TenantHealthUsagePage() {
  return (
    <div className="w-full">
      <TenantUsageLimitsScreen />
    </div>
  );
}
