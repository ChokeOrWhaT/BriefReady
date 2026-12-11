import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  HelpCircle,
} from 'lucide-react';
import { AppShell } from '@/components/workspace/AppShell';
import { Card, EmptyState, StatusBadge } from '@/components/ui/primitives';
import { requireServerSession } from '@/lib/auth/server-guard';
import { getRepository } from '@/lib/data';
import { formatDate, formatDateTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function ClientPortalDashboard() {
  const { user, backendMode, aiMode } = await requireServerSession('any');
  const repo = getRepository();

  const [projects, tasks, activity] = await Promise.all([
    repo.listProjectsForUser(user.id),
    repo.listAllTasksForUser(user.id),
    repo.listAllActivityForUser(user.id),
  ]);

  const totalOpenQuestions = projects.reduce((s, p) => s + p.openQuestions, 0);
  const awaitingApproval = projects.filter(
    (p) => p.lifecycleStatus === 'Awaiting approval'
  );
  const upcomingMilestones = tasks
    .filter((t) => t.milestone && t.status !== 'Completed')
    .slice(0, 6);

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <div className="space-y-8">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
            Client Portal
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-[#111111]">
            Welcome, {user.fullName}
          </h1>
          <p className="mt-1 text-sm text-[#666670]">
            Review questions, approve project scope, and track milestone progress across your invited projects.
          </p>
        </div>

        {/* Summary Metrics */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#777777]">Assigned Projects</span>
              <CheckCircle2 className="h-4 w-4 text-[#A99AF7]" />
            </div>
            <p className="font-display mt-3 text-3xl font-bold text-[#111111]">
              {projects.length}
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#777777]">Questions Awaiting Your Answer</span>
              <HelpCircle className="h-4 w-4 text-[#D97706]" />
            </div>
            <p className="font-display mt-3 text-3xl font-bold text-[#111111]">
              {totalOpenQuestions}
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#777777]">Scopes Ready for Sign-off</span>
              <ClipboardCheck className="h-4 w-4 text-[#15803D]" />
            </div>
            <p className="font-display mt-3 text-3xl font-bold text-[#111111]">
              {awaitingApproval.length}
            </p>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-[#111111]">
              Your Projects
            </h2>

            {projects.length === 0 ? (
              <EmptyState
                title="No projects invited yet"
                description="Ask your developer to generate a BriefReady invitation link bound to your email address."
              />
            ) : (
              <div className="space-y-3">
                {projects.map((p) => (
                  <Link
                    key={p.id}
                    href={`/portal/projects/${p.id}`}
                    className="studio-card studio-card-hover block rounded-2xl p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-base font-bold text-[#111111]">
                            {p.name}
                          </h3>
                          {p.demo && <StatusBadge tone="neutral" label="Sample Data" />}
                        </div>
                        <p className="mt-0.5 text-xs text-[#777777]">{p.workspaceName}</p>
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

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#666670]">
                      <div className="flex flex-wrap items-center gap-2">
                        {p.openQuestions > 0 ? (
                          <span className="inline-flex items-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#92400E]">
                            Action needed: {p.openQuestions} question{p.openQuestions === 1 ? '' : 's'}
                          </span>
                        ) : p.lifecycleStatus === 'Awaiting approval' ? (
                          <span className="inline-flex items-center rounded-full border border-[#DFCEF9] bg-[#F4EEFE] px-2.5 py-0.5 text-[11px] font-semibold text-[#4D348B]">
                            Ready for your approval
                          </span>
                        ) : (
                          <span>
                            {p.completedTasks}/{p.totalTasks} tasks complete
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#111111] px-3 py-1.5 text-xs font-semibold text-white">
                        <span>Open project</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAFD]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${p.progress}%`,
                          background: 'linear-gradient(90deg, #A99AF7, #DDA8F5)',
                        }}
                      />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6 lg:col-span-5">
            <Card>
              <h2 className="font-display flex items-center gap-2 text-base font-bold text-[#111111]">
                <CalendarClock className="h-4 w-4 text-[#A99AF7]" />
                Upcoming Milestones
              </h2>
              <div className="mt-4 space-y-2.5">
                {upcomingMilestones.length === 0 ? (
                  <p className="text-xs text-[#777777]">No upcoming milestones scheduled yet.</p>
                ) : (
                  upcomingMilestones.map((m) => (
                    <Link
                      key={m.id}
                      href={`/portal/projects/${m.projectId}`}
                      className="flex items-center justify-between rounded-xl border border-[#EFEFF5] bg-[#FAFAFC] px-3.5 py-2.5 text-xs hover:border-[#C9A8FF]"
                    >
                      <div>
                        <p className="font-semibold text-[#111111]">{m.title}</p>
                        <p className="text-[11px] text-[#777777]">
                          {m.projectName} · {m.status}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-[#5C469C]">
                        {formatDate(m.dueDate)}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            </Card>

            <Card>
              <h2 className="font-display text-base font-bold text-[#111111]">
                Recent Updates
              </h2>
              <div className="mt-4 space-y-3">
                {activity.length === 0 ? (
                  <p className="text-xs text-[#777777]">No project updates yet.</p>
                ) : (
                  activity.slice(0, 6).map((a) => (
                    <div key={a.id} className="border-b border-[#F3F2F8] pb-2.5 text-xs last:border-0">
                      <p className="text-[#111111]">{a.summary}</p>
                      <p className="mt-0.5 text-[11px] text-[#888894]">
                        {a.projectName} · {formatDateTime(a.createdAt)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
