'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, CheckSquare, FileText, FolderOpen, LayoutGrid, MessageSquare } from 'lucide-react';
import { StatusBadge } from '@/components/ui/primitives';
import type { DeveloperProjectView } from '@/lib/types';
import { cn } from '@/lib/utils';

export function ProjectHeader({ view }: { view: DeveloperProjectView }) {
  const pathname = usePathname();
  const base = `/dashboard/projects/${view.project.id}`;

  const openDraftQuestions = view.questions.filter((q) => q.status === 'draft').length;
  const tabs: Array<{
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { label: 'Overview', href: base, icon: LayoutGrid },
    { label: 'Requirements & Brief', href: `${base}/requirements`, icon: FileText },
    {
      label: 'Collaboration & Q&A',
      href: `${base}/collaboration`,
      icon: MessageSquare,
      badge: view.openQuestions + openDraftQuestions > 0 ? view.openQuestions + openDraftQuestions : undefined,
    },
    {
      label: 'Tasks & Progress',
      href: `${base}/tasks`,
      icon: CheckSquare,
      badge: view.totalTasks > 0 ? view.totalTasks : undefined,
    },
    {
      label: 'Files',
      href: `${base}/files`,
      icon: FolderOpen,
      badge: view.files.length > 0 ? view.files.length : undefined,
    },
  ];

  const tone =
    view.lifecycleStatus === 'Approved' || view.lifecycleStatus === 'Completed'
      ? 'confirmed'
      : view.lifecycleStatus === 'Awaiting approval'
        ? 'unclear'
        : 'lavender';

  return (
    <div className="no-print mb-6 space-y-4">
      <div>
        <Link
          href="/dashboard/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777777] hover:text-[#111111]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All projects</span>
        </Link>

        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">
                {view.project.name}
              </h1>
              <StatusBadge tone={tone} label={view.lifecycleStatus} />
              {view.project.demo && <StatusBadge tone="neutral" label="Sample Data" />}
            </div>
            <p className="mt-1 text-sm text-[#666670]">
              Client: <strong className="text-[#111111]">{view.project.clientName}</strong>
              {view.project.clientEmail ? ` · ${view.project.clientEmail}` : ''} · Workspace:{' '}
              <span>{view.workspace.name}</span> · Your role:{' '}
              <span className="font-mono text-xs">{view.currentRole}</span>
            </p>
          </div>

          <div className="studio-card min-w-[168px] rounded-2xl px-4 py-3 text-right">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#777777]">
                Progress
              </p>
              <p className="font-mono text-sm font-bold text-[#111111]">
                {view.progress}%
              </p>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EFEAFD]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${view.progress}%`,
                  background: 'linear-gradient(90deg, #A99AF7, #DDA8F5)',
                }}
              />
            </div>
            <p className="mt-1 text-[10.5px] text-[#777777]">
              {view.completedTasks}/{view.totalTasks} tasks complete
            </p>
          </div>
        </div>
      </div>

      <nav
        aria-label="Project sections"
        className="flex gap-1 overflow-x-auto rounded-2xl border border-[#EAEAEF] bg-white p-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active =
            tab.href === base ? pathname === base : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition',
                active
                  ? 'bg-[#111111] text-white'
                  : 'text-[#666670] hover:bg-[#F5F3FC] hover:text-[#111111]'
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none',
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[#F1F0F6] text-[#55555E]'
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
