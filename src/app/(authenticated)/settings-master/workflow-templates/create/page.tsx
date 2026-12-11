'use client';

import { Suspense } from 'react';
import { WorkflowTemplateCreateScreen } from '@/components/settings-master/WorkflowTemplateCreateScreen';

export default function WorkflowTemplateCreatePage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-slate-500">Loading workflow template editor...</div>}>
      <WorkflowTemplateCreateScreen />
    </Suspense>
  );
}
