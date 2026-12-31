'use client';

import React from 'react';
import { RequestBillingScreen } from './RequestBillingScreen';

export function AdditionalStorageScreen() {
  return <RequestBillingScreen requestType="storage" />;
}
