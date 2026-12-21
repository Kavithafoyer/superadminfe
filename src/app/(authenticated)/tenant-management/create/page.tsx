'use client';

import React from 'react';
import { AddTenantWizard } from '@/components/tenant-settings/AddTenantWizard';

export default function TenantCreatePage() {
  return (
    <div className="w-full">
      <AddTenantWizard apiMode="tenant-management" backPath="/tenant-management/all" />
    </div>
  );
}
