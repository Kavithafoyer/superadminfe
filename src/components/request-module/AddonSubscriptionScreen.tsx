'use client';

import React from 'react';
import { RequestBillingScreen } from './RequestBillingScreen';

export function AddonSubscriptionScreen() {
  return <RequestBillingScreen requestType="addon" />;
}
