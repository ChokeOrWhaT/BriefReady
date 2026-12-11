'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CheckSquare,
  FolderOpen,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import { BriefReadyLogo } from '@/components/brand/BriefReadyLogo';
import type { Profile } from '@/lib/types';
import { cn } from '@/lib/utils';

export function AppShell({
  user,
  backendMode,
  aiMode,
  children,
}: {
  user: Profile;
  backendMode: 'supabase' | 'local_sandbox';
  aiMode: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isPortal = user.persona === 'client' || pathname.startsWith('/portal');

  const navItems = isPortal
    ? [
        { label: 'Client Portal', href: '/portal', icon: LayoutDashboard },
        { label: 'Settings', href: '/portal/settings', icon: Settings },
      ]
    : [
        { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Projects', href: '/dashboard/projects', icon: FolderKanban },
        { label: 'Tasks', href: '/dashboard/tasks', icon: CheckSquare },
        { label: 'Files', href: '/dashboard/files', icon: FolderOpen },
        { label: 'Settings', href: '/dashboard/settings', icon: Settings },
      ];

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-transparent">
      {/* Honest mode banner when running without Supabase or Anthropic keys */}
      {(backendMode === 'local_sandbox' || aiMode === 'local_scanner') && (
        <div className="no-print border-b border-[#E5DDF9] bg-[#F7F3FE] px-4 py-1.5 text-center text-[11.5px] text-[#4B3984]">
          {backendMode === 'local_sandbox' ? (
            <span>
              <strong>Local Sandbox Mode</strong> (server file persistence in{' '}
              <code className="font-mono">data/</code>) ·{' '}
            </span>
          ) : null}
          <span>
            {aiMode === 'local_scanner'
              ? 'Deterministic Local Scanner active (add ANTHROPIC_API_KEY in .env.local for Claude AI)'
              : 'Claude AI + Verified Quote Engine active'}
          </span>
        </div>
      )}

      <header className="no-print sticky top-0 z-30 border-b border-[#EAEAEF] bg-white/96">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <BriefReadyLogo href={isPortal ? '/portal' : '/dashboard'} />

            <nav className="hidden items-center gap-1 md:flex" aria-label="Workspace navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/dashboard' || item.href === '/portal'
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px] font-medium transition',
                      active
                        ? 'bg-[#111111] text-white'
                        : 'text-[#666670] hover:bg-[#F3F2FA] hover:text-[#111111]'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {!isPortal && (
              <Link
                href="/dashboard/projects/new"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#111111] px-3.5 text-xs font-semibold text-white transition hover:bg-[#262626]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New project</span>
              </Link>
            )}

            <div className="flex items-center gap-2 rounded-xl border border-[#EAEAEF] bg-[#FAFAFC] px-3 py-1.5">
              <div className="text-right">
                <p className="text-xs font-semibold text-[#111111] leading-tight">
                  {user.fullName}
                </p>
                <p className="text-[10.5px] text-[#777777] leading-tight">
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#666670] hover:bg-white hover:text-[#111111] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E5EE] text-[#111111] md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#EFEFF5] bg-white px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/dashboard' || item.href === '/portal'
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium',
                      active
                        ? 'bg-[#111111] text-white'
                        : 'text-[#55555E] hover:bg-[#F4F2FC]'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              {!isPortal && (
                <Link
                  href="/dashboard/projects/new"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#111111] px-3 py-2 text-sm font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  <span>New project</span>
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 inline-flex items-center gap-2 rounded-xl border border-[#E5E5EE] px-3 py-2 text-sm font-medium text-[#9F1239]"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out ({user.email})</span>
              </button>
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
