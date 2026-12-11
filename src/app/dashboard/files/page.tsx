import React from 'react';
import Link from 'next/link';
import { ArrowRight, FolderOpen } from 'lucide-react';
import { AppShell } from '@/components/workspace/AppShell';
import { Card, EmptyState, StatusBadge } from '@/components/ui/primitives';
import { requireServerSession } from '@/lib/auth/server-guard';
import { getRepository } from '@/lib/data';
import { formatBytes, formatDateTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function GlobalFilesPage() {
  const { user, backendMode, aiMode } = await requireServerSession('developer');
  const repo = getRepository();
  const projects = await repo.listProjectsForUser(user.id);

  const bundles = await Promise.all(
    projects.map(async (p) => {
      const res = await repo.getProjectForUser(user.id, p.id);
      return {
        projectName: p.name,
        projectId: p.id,
        files: res.data.files,
      };
    })
  );

  const allFiles = bundles.flatMap((b) =>
    b.files.map((f) => ({ ...f, projectName: b.projectName }))
  );

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#111111]">
            Project Files Directory
          </h1>
          <p className="mt-1 text-sm text-[#666670]">
            Private documents across your assigned projects. Manage upload & sharing permissions inside each project.
          </p>
        </div>

        {allFiles.length === 0 ? (
          <EmptyState
            title="No documents uploaded yet"
            description="Open a project's Files tab to upload specifications, assets, or deliverables."
            action={
              projects[0] ? (
                <Link
                  href={`/dashboard/projects/${projects[0].id}/files`}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#111111] px-4 text-xs font-semibold text-white"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>Open {projects[0].name} files</span>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <Card className="space-y-2.5">
            {allFiles.map((f) => (
              <div
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#111111]">
                      {f.fileName}
                    </span>
                    <StatusBadge
                      tone={f.sharedWithClient ? 'confirmed' : 'neutral'}
                      label={f.sharedWithClient ? 'Shared with Client' : 'Internal Only'}
                    />
                  </div>
                  <p className="mt-1 text-xs text-[#777777]">
                    {f.projectName} · {formatBytes(f.sizeBytes)} ·{' '}
                    {formatDateTime(f.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={`/api/projects/${f.projectId}/files/${f.id}`}
                    className="rounded-lg border border-[#DFDFE8] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111]"
                  >
                    Download
                  </a>
                  <Link
                    href={`/dashboard/projects/${f.projectId}/files`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C469C] hover:underline"
                  >
                    <span>Manage</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
    </AppShell>
  );
}
