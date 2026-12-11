import React from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { AppShell } from '@/components/workspace/AppShell';
import { EmptyState, StatusBadge } from '@/components/ui/primitives';
import { requireServerSession } from '@/lib/auth/server-guard';
import { getRepository } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function ProjectsListPage() {
  const { user, backendMode, aiMode } = await requireServerSession('developer');
  const projects = await getRepository().listProjectsForUser(user.id);

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#111111]">Projects</h1>
            <p className="mt-1 text-sm text-[#666670]">
              Only projects you are explicitly assigned to appear here.
            </p>
          </div>
          <Link
            href="/dashboard/projects/new"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#111111] px-4 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New project</span>
          </Link>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            description="Create a project and paste your client's original request to begin requirement analysis."
            action={
              <Link
                href="/dashboard/projects/new"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#111111] px-4 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create project</span>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <Link
                key={p.id}
                href={`/dashboard/projects/${p.id}`}
                className="studio-card studio-card-hover flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge
                      tone={
                        p.lifecycleStatus === 'Approved' || p.lifecycleStatus === 'Completed'
                          ? 'confirmed'
                          : p.lifecycleStatus === 'Awaiting approval'
                            ? 'unclear'
                            : 'lavender'
                      }
                      label={p.lifecycleStatus}
                    />
                    {p.demo && <StatusBadge tone="neutral" label="Sample Data" />}
                  </div>
                  <h2 className="font-display mt-3 text-lg font-bold text-[#111111]">
                    {p.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#666670]">
                    Client: {p.clientName} · Role: {p.role}
                  </p>
                  {p.description && (
                    <p className="mt-2 line-clamp-2 text-xs text-[#777777]">
                      {p.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 border-t border-[#F1F0F6] pt-3.5">
                  <div className="flex items-center justify-between text-xs text-[#666670]">
                    <span>{p.openQuestions} open question(s)</span>
                    <span className="font-mono font-semibold text-[#111111]">
                      {p.progress}% done
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAFD]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${p.progress}%`,
                        background: 'linear-gradient(90deg, #A99AF7, #DDA8F5)',
                      }}
                    />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
