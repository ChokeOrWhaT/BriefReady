import React from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  HelpCircle,
  Plus,
} from 'lucide-react';
import { AppShell } from '@/components/workspace/AppShell';
import { Card, EmptyState, StatusBadge } from '@/components/ui/primitives';
import { requireServerSession } from '@/lib/auth/server-guard';
import { getRepository } from '@/lib/data';
import { formatDate, formatDateTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const { user, backendMode, aiMode } = await requireServerSession('developer');
  const repo = getRepository();

  const [projects, tasks, activity] = await Promise.all([
    repo.listProjectsForUser(user.id),
    repo.listAllTasksForUser(user.id),
    repo.listAllActivityForUser(user.id),
  ]);

  const activeProjects = projects.filter((p) => p.lifecycleStatus !== 'Completed');
  const completedProjects = projects.filter((p) => p.lifecycleStatus === 'Completed');
  const pendingClientResponses = projects.reduce((sum, p) => sum + p.openQuestions, 0);
  const awaitingApproval = projects.filter(
    (p) => p.lifecycleStatus === 'Awaiting approval'
  );
  const upcomingDeadlines = tasks
    .filter((t) => t.dueDate && t.status !== 'Completed')
    .slice(0, 6);

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <div className="space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
              Developer Workspace
            </p>
            <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-[#111111]">
              Welcome back, {user.fullName.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-[#666670]">
              Every number below is computed live from your assigned project records.
            </p>
          </div>

          <Link
            href="/dashboard/projects/new"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#111111] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#262626]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create project</span>
          </Link>
        </div>

        {/* Metrics Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#777777]">Active Projects</span>
              <FolderKanban className="h-4 w-4 text-[#A99AF7]" aria-hidden="true" />
            </div>
            <p className="font-display mt-3 text-3xl font-bold text-[#111111]">
              {activeProjects.length}
            </p>
            <p className="mt-1 text-xs text-[#777777]">
              {projects.length} total assigned
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#777777]">Completed Projects</span>
              <CheckCircle2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
            </div>
            <p className="font-display mt-3 text-3xl font-bold text-[#111111]">
              {completedProjects.length}
            </p>
            <p className="mt-1 text-xs text-[#777777]">All tasks finished</p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#777777]">Pending Client Answers</span>
              <HelpCircle className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
            </div>
            <p className="font-display mt-3 text-3xl font-bold text-[#111111]">
              {pendingClientResponses}
            </p>
            <p className="mt-1 text-xs text-[#777777]">Published questions open</p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#777777]">Awaiting Approval</span>
              <ClipboardCheck className="h-4 w-4 text-[#7E6BC4]" aria-hidden="true" />
            </div>
            <p className="font-display mt-3 text-3xl font-bold text-[#111111]">
              {awaitingApproval.length}
            </p>
            <p className="mt-1 text-xs text-[#777777]">Briefs pending sign-off</p>
          </Card>
        </div>

        {/* Projects List + Upcoming Deadlines / Activity */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#111111]">
                Your Projects
              </h2>
              <Link
                href="/dashboard/projects"
                className="text-xs font-semibold text-[#5C469C] hover:underline"
              >
                View all →
              </Link>
            </div>

            {projects.length === 0 ? (
              <EmptyState
                title="No projects assigned yet"
                description="Create your first project and paste a client request to extract verified requirements."
                action={
                  <Link
                    href="/dashboard/projects/new"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#111111] px-4 text-xs font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create your first project</span>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {projects.slice(0, 6).map((p) => (
                  <Link
                    key={p.id}
                    href={`/dashboard/projects/${p.id}`}
                    className="studio-card studio-card-hover block rounded-2xl p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-[#111111]">
                            {p.name}
                          </h3>
                          {p.demo && <StatusBadge tone="neutral" label="Sample Data" />}
                        </div>
                        <p className="mt-0.5 text-xs text-[#777777]">
                          Client: {p.clientName} · {p.workspaceName}
                        </p>
                      </div>
                      <StatusBadge
                        tone={
                          p.lifecycleStatus === 'Approved' ||
                          p.lifecycleStatus === 'Completed'
                            ? 'confirmed'
                            : p.lifecycleStatus === 'Awaiting approval'
                              ? 'unclear'
                              : 'lavender'
                        }
                        label={p.lifecycleStatus}
                      />
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-[#666670]">
                        <span>
                          {p.completedTasks}/{p.totalTasks} tasks · {p.openQuestions} open Q(s)
                        </span>
                        <span className="font-mono font-semibold text-[#111111]">
                          {p.progress}%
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

          <div className="space-y-6 lg:col-span-5">
            {/* Upcoming Deadlines */}
            <Card>
              <div className="flex items-center justify-between">
                <h2 className="font-display flex items-center gap-2 text-base font-bold text-[#111111]">
                  <CalendarClock className="h-4 w-4 text-[#A99AF7]" aria-hidden="true" />
                  <span>Upcoming Deadlines</span>
                </h2>
                <Link
                  href="/dashboard/tasks"
                  className="text-xs font-semibold text-[#5C469C] hover:underline"
                >
                  All tasks
                </Link>
              </div>
              <div className="mt-4 space-y-2.5">
                {upcomingDeadlines.length === 0 ? (
                  <p className="text-xs text-[#777777]">No upcoming task due dates.</p>
                ) : (
                  upcomingDeadlines.map((t) => (
                    <Link
                      key={t.id}
                      href={`/dashboard/projects/${t.projectId}/tasks`}
                      className="flex items-center justify-between rounded-xl border border-[#EFEFF5] bg-[#FAFAFC] px-3.5 py-2.5 transition hover:border-[#C9A8FF]"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="truncate text-xs font-semibold text-[#111111]">
                          {t.milestone ? '◆ ' : ''}
                          {t.title}
                        </p>
                        <p className="truncate text-[11px] text-[#777777]">
                          {t.projectName} · {t.status}
                        </p>
                      </div>
                      <span className="font-mono shrink-0 text-[11px] font-medium text-[#5C469C]">
                        {formatDate(t.dueDate)}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            </Card>

            {/* Recent Activity */}
            <Card>
              <h2 className="font-display flex items-center gap-2 text-base font-bold text-[#111111]">
                <Activity className="h-4 w-4 text-[#A99AF7]" aria-hidden="true" />
                <span>Recent Activity</span>
              </h2>
              <div className="mt-4 space-y-3">
                {activity.length === 0 ? (
                  <p className="text-xs text-[#777777]">No recorded activity yet.</p>
                ) : (
                  activity.slice(0, 8).map((a) => (
                    <div key={a.id} className="border-b border-[#F3F2F8] pb-2.5 last:border-0 last:pb-0">
                      <p className="text-xs text-[#111111]">{a.summary}</p>
                      <p className="mt-0.5 text-[11px] text-[#888894]">
                        {a.projectName} · {formatDateTime(a.createdAt)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {awaitingApproval.length > 0 && (
              <Card className="border-[#FDE68A] bg-[#FFFDF5]">
                <h2 className="font-display text-sm font-bold text-[#9A5B04]">
                  Projects Awaiting Scope Approval
                </h2>
                <div className="mt-2.5 space-y-2">
                  {awaitingApproval.map((p) => (
                    <Link
                      key={p.id}
                      href={`/dashboard/projects/${p.id}/requirements`}
                      className="flex items-center justify-between text-xs font-semibold text-[#111111] hover:underline"
                    >
                      <span>{p.name}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
