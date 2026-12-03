'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function InstanceRequestsPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/tenant-management/registration');
  }, [router]);

  return null;
}
