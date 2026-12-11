import React from 'react';
import { AppShell } from '@/components/workspace/AppShell';
import { ProjectHeader } from '@/components/workspace/ProjectHeader';
import { RequirementsStudio } from '@/components/workspace/RequirementsStudio';
import { loadDeveloperProject } from '@/lib/auth/project-loader';

export const dynamic = 'force-dynamic';

export default async function ProjectRequirementsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, backendMode, aiMode, view } = await loadDeveloperProject(id);

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <ProjectHeader view={view} />
      <RequirementsStudio initialView={view} />
    </AppShell>
  );
}
