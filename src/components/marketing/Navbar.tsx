'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { BriefReadyLogo } from '@/components/brand/BriefReadyLogo';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { label: 'Home', href: '/#top' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Features', href: '/#features' },
  { label: 'For freelancers', href: '/#for-freelancers' },
  { label: 'For clients', href: '/#for-clients' },
];

export function Navbar({
  userEmail,
  userPersona,
}: {
  userEmail?: string | null;
  userPersona?: string | null;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const workspaceHref = userPersona === 'client' ? '/portal' : '/dashboard';

  return (
    <header className="sticky top-0 z-40 w-full px-4 pt-3 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between rounded-2xl border border-[#E8E8EF]/95 bg-white/96 px-4 py-2.5 shadow-[0_6px_28px_-14px_rgba(17,17,17,0.12)] sm:px-5">
        <BriefReadyLogo href="/" />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="rounded-lg px-3 py-1.5 text-[13.5px] font-medium text-[#55555E] transition-colors hover:bg-[#F4F2FB] hover:text-[#111111]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          {userEmail ? (
            <Link
              href={workspaceHref}
              className="inline-flex h-9 items-center rounded-xl bg-[#111111] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#262626]"
            >
              Open workspace
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-3.5 py-1.5 text-[13.5px] font-medium text-[#111111] transition-colors hover:bg-[#F4F2FB]"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-xl bg-[#111111] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#262626]"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8E8EF] text-[#111111] lg:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      <div
        className={cn(
          'mx-auto mt-2 max-w-6xl overflow-hidden rounded-2xl border border-[#E8E8EF] bg-white shadow-lg transition-all duration-200 lg:hidden',
          mobileOpen ? 'max-h-[420px] opacity-100 p-4' : 'max-h-0 opacity-0 pointer-events-none border-0 p-0'
        )}
      >
        <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-[#33333A] hover:bg-[#F5F2FD] hover:text-[#111111]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-3 flex flex-col gap-2 border-t border-[#EFEFF5] pt-3">
          {userEmail ? (
            <Link
              href={workspaceHref}
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-[#111111] px-4 text-sm font-semibold text-white"
            >
              Open workspace
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E2E2EC] bg-white px-4 text-sm font-medium text-[#111111]"
              >
                Login
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#111111] px-4 text-sm font-semibold text-white"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
