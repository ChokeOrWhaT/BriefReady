import React from 'react';
import { AppShell } from '@/components/workspace/AppShell';
import { ProjectHeader } from '@/components/workspace/ProjectHeader';
import { CollaborationStudio } from '@/components/workspace/CollaborationStudio';
import { loadDeveloperProject } from '@/lib/auth/project-loader';
import { getRepository } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function ProjectCollaborationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, backendMode, aiMode, view } = await loadDeveloperProject(id);
  const { members: workspaceMembers } = await getRepository().listWorkspaceMembers(
    user.id,
    view.workspace.id
  );

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <ProjectHeader view={view} />
      <CollaborationStudio initialView={view} workspaceMembers={workspaceMembers} />
    </AppShell>
  );
}
