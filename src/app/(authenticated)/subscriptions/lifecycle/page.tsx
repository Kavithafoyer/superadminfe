'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SubscriptionLifecycleScreen } from '@/components/subscriptions/SubscriptionLifecycleScreen';

export default function SubscriptionLifecyclePage() {
  const router = useRouter();
  const [fromCustomerMaster, setFromCustomerMaster] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setFromCustomerMaster(
        window.sessionStorage.getItem('from_customer_master') === '1' ||
          new URLSearchParams(window.location.search).get('from') === 'customer-master',
      );
    }
  }, []);

  return (
    <div className="w-full space-y-3">
      {fromCustomerMaster && (
        <div className="px-4 pt-4 md:px-6">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (typeof window !== 'undefined') window.sessionStorage.removeItem('from_customer_master');
              router.push('/customer/master');
            }}
            className="gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>Back to Customer Master</span>
          </Button>
        </div>
      )}
      <SubscriptionLifecycleScreen />
    </div>
  );
}
