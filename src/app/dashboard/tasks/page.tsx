import React from 'react';
import Link from 'next/link';
import { Flag } from 'lucide-react';
import { AppShell } from '@/components/workspace/AppShell';
import { Card, EmptyState, StatusBadge } from '@/components/ui/primitives';
import { requireServerSession } from '@/lib/auth/server-guard';
import { getRepository } from '@/lib/data';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function GlobalTasksPage() {
  const { user, backendMode, aiMode } = await requireServerSession('developer');
  const tasks = await getRepository().listAllTasksForUser(user.id);

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#111111]">
            All Tasks & Milestones
          </h1>
          <p className="mt-1 text-sm text-[#666670]">
            Aggregated across all projects you belong to. Click any task to update its status.
          </p>
        </div>

        {tasks.length === 0 ? (
          <EmptyState
            title="No tasks yet"
            description="Open any project and add delivery tasks or milestones."
            action={
              <Link
                href="/dashboard/projects"
                className="inline-flex h-10 items-center rounded-xl bg-[#111111] px-4 text-xs font-semibold text-white"
              >
                Browse projects
              </Link>
            }
          />
        ) : (
          <Card className="space-y-2.5">
            {tasks.map((t) => (
              <Link
                key={t.id}
                href={`/dashboard/projects/${t.projectId}/tasks`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-4 transition hover:border-[#C9A8FF]"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {t.milestone && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E9DDFB] px-2 py-0.5 text-[10px] font-bold text-[#4D348B]">
                        <Flag className="h-2.5 w-2.5" /> Milestone
                      </span>
                    )}
                    <span className="text-sm font-semibold text-[#111111]">
                      {t.title}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#777777]">
                    {t.projectName} · {t.priority} priority
                    {t.dueDate ? ` · Due ${formatDate(t.dueDate)}` : ''}
                  </p>
                </div>

                <StatusBadge
                  tone={
                    t.status === 'Completed'
                      ? 'confirmed'
                      : t.status === 'Blocked'
                        ? 'missing'
                        : t.status === 'In Progress' || t.status === 'Under Review'
                          ? 'lavender'
                          : 'neutral'
                  }
                  label={t.status}
                />
              </Link>
            ))}
          </Card>
        )}
      </div>
    </AppShell>
  );
}
