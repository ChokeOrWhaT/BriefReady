import React from 'react';
import { AppShell } from '@/components/workspace/AppShell';
import { ClientPortalView } from '@/components/portal/ClientPortalView';
import { loadClientProject } from '@/lib/auth/project-loader';

export const dynamic = 'force-dynamic';

export default async function ClientProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, backendMode, aiMode, view } = await loadClientProject(id);

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <ClientPortalView initialView={view} />
    </AppShell>
  );
}
