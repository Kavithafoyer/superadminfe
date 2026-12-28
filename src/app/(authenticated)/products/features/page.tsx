'use client';

import React, { Suspense } from 'react';
import { FeatureConfigurationMasterScreen } from '@/components/products/FeatureConfigurationMasterScreen';

export default function ProductFeatureConfigurationPage() {
  return (
    <Suspense fallback={null}>
      <FeatureConfigurationMasterScreen />
    </Suspense>
  );
}
