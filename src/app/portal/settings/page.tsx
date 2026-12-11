import React from 'react';
import { AppShell } from '@/components/workspace/AppShell';
import { SettingsWorkspace } from '@/components/workspace/SettingsWorkspace';
import { requireServerSession } from '@/lib/auth/server-guard';

export const dynamic = 'force-dynamic';

export default async function ClientSettingsPage() {
  const { user, backendMode, aiMode } = await requireServerSession('any');

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#111111]">
            Client Account Settings
          </h1>
          <p className="mt-1 text-sm text-[#666670]">
            Manage your display name and review your verification status.
          </p>
        </div>
        <SettingsWorkspace
          initialUser={user}
          initialWorkspaces={[]}
          initialWorkspaceMembers={{}}
        />
      </div>
    </AppShell>
  );
}
