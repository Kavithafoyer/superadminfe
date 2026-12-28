// 'use client';
//
// import React from 'react';
// import { SubscriptionTrialsScreen } from '@/components/subscriptions/SubscriptionTrialsScreen';
//
// export default function TenantTrialsPage() {
//   return (
//     <div className="w-full">
//       <SubscriptionTrialsScreen />
//     </div>
//   );
// }

import { redirect } from 'next/navigation';

export default function TenantTrialsPage() {
  redirect('/subscriptions/lifecycle');
}
