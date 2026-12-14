'use client';

import { useRouter } from 'next/navigation';
import { Layers } from 'lucide-react';
import { SettingsMasterHeader } from './SettingsMasterShared';
import { WorkflowTabs } from './SettingsControls';
import { WorkflowTemplatesListPanel } from './WorkflowTemplatesListPanel';

export function WorkflowTemplatesListScreen() {
  const router = useRouter();

  return (
    <div className="space-y-5 pb-8">
      <SettingsMasterHeader
        breadcrumbs={['Workflow Templates']}
        icon={Layers}
        title="Workflow Templates"
        subtitle="Manage reusable approval and business workflow templates, stages, and activation status."
      />
      <WorkflowTabs active="workflow-templates" />
      <WorkflowTemplatesListPanel
        onNewTemplate={() => router.push('/settings-master/workflow-templates/create')}
        onEditTemplate={(tpl) =>
          router.push(`/settings-master/workflow-templates/create?id=${tpl.id}`)
        }
      />
    </div>
  );
}
