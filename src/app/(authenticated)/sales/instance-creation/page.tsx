'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function InstanceCreationPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/tenant-management/onboarding');
  }, [router]);

  return null;
}
