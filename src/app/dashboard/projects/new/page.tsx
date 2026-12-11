import React from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/workspace/AppShell';
import { NewProjectForm } from '@/components/workspace/NewProjectForm';
import { EmptyState } from '@/components/ui/primitives';
import { requireServerSession } from '@/lib/auth/server-guard';
import { getRepository } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function NewProjectPage() {
  const { user, backendMode, aiMode } = await requireServerSession('developer');
  const workspaces = await getRepository().listWorkspaces(user.id);

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
            New Project
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-[#111111]">
            Paste the original client request
          </h1>
          <p className="mt-1.5 text-sm text-[#666670]">
            The original client text is stored permanently read-only as your source of truth.
          </p>
        </div>

        {workspaces.length === 0 ? (
          <EmptyState
            title="Create a workspace first"
            description="Projects live inside a workspace. Head to Settings to create your workspace."
            action={
              <Link
                href="/dashboard/settings"
                className="inline-flex h-10 items-center rounded-xl bg-[#111111] px-4 text-xs font-semibold text-white"
              >
                Open Workspace Settings
              </Link>
            }
          />
        ) : (
          <NewProjectForm workspaces={workspaces} />
        )}
      </div>
    </AppShell>
  );
}
