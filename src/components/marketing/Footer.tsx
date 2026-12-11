import React from 'react';
import Link from 'next/link';
import { BriefReadyLogo } from '@/components/brand/BriefReadyLogo';

const FOOTER_LINKS = [
  { label: 'About', href: '/about' },
  { label: 'Features', href: '/#features' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Contact', href: '/contact' },
];

export function Footer() {
  return (
    <footer className="border-t border-[#EAEAEF] bg-white/94 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <BriefReadyLogo href="/" />
          <p className="mt-2 text-xs text-[#777777]">
            From unclear requests to clear, agreed project delivery.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-5" aria-label="Footer navigation">
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-xs font-medium text-[#666670] transition hover:text-[#111111]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
