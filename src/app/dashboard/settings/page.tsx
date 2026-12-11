import React from 'react';
import { AppShell } from '@/components/workspace/AppShell';
import { SettingsWorkspace } from '@/components/workspace/SettingsWorkspace';
import { requireServerSession } from '@/lib/auth/server-guard';
import { getRepository } from '@/lib/data';
import type { WorkspaceMember } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const { user, backendMode, aiMode } = await requireServerSession('developer');
  const repo = getRepository();
  const workspaces = await repo.listWorkspaces(user.id);

  const memberMap: Record<string, WorkspaceMember[]> = {};
  for (const w of workspaces) {
    const res = await repo.listWorkspaceMembers(user.id, w.id).catch(() => ({
      members: [],
      invitations: [],
    }));
    memberMap[w.id] = res.members;
  }

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#111111]">
            Workspace & Profile Settings
          </h1>
          <p className="mt-1 text-sm text-[#666670]">
            Manage your profile, team workspaces, and role permissions.
          </p>
        </div>

        <SettingsWorkspace
          initialUser={user}
          initialWorkspaces={workspaces}
          initialWorkspaceMembers={memberMap}
        />
      </div>
    </AppShell>
  );
}
