import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FolderOpen,
  Lock,
  MessageSquare,
} from 'lucide-react';
import { AppShell } from '@/components/workspace/AppShell';
import { ProjectHeader } from '@/components/workspace/ProjectHeader';
import { Card, StatusBadge } from '@/components/ui/primitives';
import { loadDeveloperProject } from '@/lib/auth/project-loader';
import { formatDateTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function ProjectOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, backendMode, aiMode, view } = await loadDeveloperProject(id);
  const latest = view.versions[view.versions.length - 1] ?? null;
  const briefApproved = view.brief?.status === 'approved';
  const hasPublishedOrAnswered = view.questions.some((q) => q.status !== 'draft');

  const workflowSteps = [
    {
      num: '1',
      title: 'Client Request',
      sub: view.originalRequest ? 'Captured' : 'Missing',
      href: `/dashboard/projects/${view.project.id}`,
      done: Boolean(view.originalRequest),
    },
    {
      num: '2',
      title: 'Analyze & Brief',
      sub: latest ? `v${latest.version} ready` : 'Not run yet',
      href: `/dashboard/projects/${view.project.id}/requirements`,
      done: Boolean(latest),
    },
    {
      num: '3',
      title: 'Client Q&A',
      sub: `${view.openQuestions} open`,
      href: `/dashboard/projects/${view.project.id}/collaboration`,
      done: hasPublishedOrAnswered && view.openQuestions === 0,
    },
    {
      num: '4',
      title: 'Deliver Tasks',
      sub: briefApproved ? `${view.progress}% done` : 'Awaiting sign-off',
      href: `/dashboard/projects/${view.project.id}/tasks`,
      done: view.totalTasks > 0 && view.completedTasks === view.totalTasks,
    },
  ];

  return (
    <AppShell user={user} backendMode={backendMode} aiMode={aiMode}>
      <ProjectHeader view={view} />

      {/* 4-Step Developer Workflow Guide */}
      <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {workflowSteps.map((s) => (
          <Link
            key={s.num}
            href={s.href}
            className="studio-card studio-card-hover flex items-center gap-3 rounded-2xl p-3.5"
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                s.done
                  ? 'bg-[#15803D] text-white'
                  : 'bg-[#F0EFF6] text-[#4B3984]'
              }`}
            >
              {s.done ? '✓' : s.num}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#111111]">{s.title}</p>
              <p className="truncate text-[11px] text-[#777777]">{s.sub}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Original Request Card */}
          <Card>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold text-[#111111]">
                Original Client Request
              </h2>
              <StatusBadge tone="locked" label="Read-Only Source" />
            </div>
            <p className="mt-3 whitespace-pre-wrap rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-4 text-sm leading-relaxed text-[#222228]">
              {view.originalRequest?.text || 'No original request recorded.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#777777]">
                Recorded {formatDateTime(view.originalRequest?.createdAt)}
              </span>
              <Link
                href={`/dashboard/projects/${view.project.id}/requirements`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] px-4 py-2 text-xs font-semibold text-white"
              >
                <span>{latest ? 'Open Analysis & Brief' : 'Run Initial Analysis'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>

          {/* Latest Analysis Summary */}
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#111111]">
                Requirement Clarity Summary
              </h2>
              {latest && (
                <span className="font-mono text-xs text-[#777777]">
                  Analysis v{latest.version}
                </span>
              )}
            </div>

            {!latest ? (
              <p className="mt-3 text-sm text-[#777777]">
                Not analysed yet. Open Requirements & Brief to extract Confirmed,
                Unclear, and Missing items.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-3.5">
                  <p className="text-[11px] font-bold uppercase text-[#15803D]">Confirmed</p>
                  <p className="font-display mt-1 text-2xl font-bold text-[#111111]">
                    {latest.confirmed.length}
                  </p>
                </div>
                <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5">
                  <p className="text-[11px] font-bold uppercase text-[#9A5B04]">Unclear</p>
                  <p className="font-display mt-1 text-2xl font-bold text-[#111111]">
                    {latest.unclear.length}
                  </p>
                </div>
                <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-3.5">
                  <p className="text-[11px] font-bold uppercase text-[#9F1239]">Missing</p>
                  <p className="font-display mt-1 text-2xl font-bold text-[#111111]">
                    {latest.missing.length}
                  </p>
                </div>
                <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3.5">
                  <p className="text-[11px] font-bold uppercase text-[#475569]">Unverified</p>
                  <p className="font-display mt-1 text-2xl font-bold text-[#111111]">
                    {latest.unverified.length}
                  </p>
                </div>
              </div>
            )}
          </Card>

          {/* Activity Feed */}
          <Card>
            <h2 className="font-display text-base font-bold text-[#111111]">
              Project Activity Log
            </h2>
            <div className="mt-4 space-y-3">
              {view.activity.length === 0 ? (
                <p className="text-xs text-[#777777]">No recorded events yet.</p>
              ) : (
                view.activity.slice(0, 12).map((act) => (
                  <div
                    key={act.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3F2F8] pb-2.5 text-xs last:border-0 last:pb-0"
                  >
                    <p className="text-[#111111]">{act.summary}</p>
                    <span className="font-mono text-[11px] text-[#888894]">
                      {formatDateTime(act.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Right Column Quick Modules */}
        <div className="space-y-4 lg:col-span-4">
          <Card className="space-y-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#777777]">
              Scope & Brief
            </h2>
            {view.brief ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#111111]">
                    Brief v{view.brief.version}
                  </span>
                  <StatusBadge
                    tone={view.brief.status === 'approved' ? 'confirmed' : 'lavender'}
                    label={view.brief.status.replace('_', ' ')}
                  />
                </div>
                <Link
                  href={`/dashboard/projects/${view.project.id}/requirements`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#DFDFE8] bg-white px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#C9A8FF]"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  <span>Edit & Approve Brief</span>
                </Link>
              </>
            ) : (
              <p className="text-xs text-[#777777]">
                Run requirement analysis to generate the initial structured project brief.
              </p>
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#777777]">
              Client Collaboration
            </h2>
            <p className="text-xs text-[#55555E]">
              {view.openQuestions} published question(s) awaiting reply ·{' '}
              {view.questions.filter((q) => q.status === 'answered').length} answered
            </p>
            <Link
              href={`/dashboard/projects/${view.project.id}/collaboration`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#DFDFE8] bg-white px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#C9A8FF]"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Manage Invites & Q&A</span>
            </Link>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#777777]">
              Files & Team
            </h2>
            <p className="text-xs text-[#55555E]">
              {view.files.length} file(s) · {view.members.length} member(s) assigned
            </p>
            <div className="flex flex-col gap-2">
              <Link
                href={`/dashboard/projects/${view.project.id}/files`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DFDFE8] bg-white px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#C9A8FF]"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Open Project Files</span>
              </Link>
              <Link
                href={`/dashboard/projects/${view.project.id}/tasks`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DFDFE8] bg-white px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#C9A8FF]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Tasks & Milestones</span>
              </Link>
            </div>
          </Card>

          <div className="rounded-2xl border border-[#ECECF4] bg-white p-4 text-xs text-[#666670]">
            <p className="flex items-center gap-1.5 font-semibold text-[#111111]">
              <Lock className="h-3.5 w-3.5 text-[#A99AF7]" />
              Access Control Enforced
            </p>
            <p className="mt-1">
              Workspace membership never grants automatic access to projects. Only
              explicitly invited members can view this workspace.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
