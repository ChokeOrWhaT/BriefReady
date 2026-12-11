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

  const tabs = [
    { label: 'Overview', href: base, icon: LayoutGrid },
    { label: 'Requirements & Brief', href: `${base}/requirements`, icon: FileText },
    { label: 'Collaboration & Q&A', href: `${base}/collaboration`, icon: MessageSquare },
    { label: 'Tasks & Progress', href: `${base}/tasks`, icon: CheckSquare },
    { label: 'Files', href: `${base}/files`, icon: FolderOpen },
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

          <div className="studio-card rounded-xl px-4 py-2.5 text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#777777]">
              Task Progress
            </p>
            <p className="font-mono text-lg font-bold text-[#111111]">
              {view.progress}%{' '}
              <span className="text-xs font-normal text-[#777777]">
                ({view.completedTasks}/{view.totalTasks})
              </span>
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
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
