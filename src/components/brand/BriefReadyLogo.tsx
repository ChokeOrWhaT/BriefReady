import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface LogoProps {
  href?: string;
  className?: string;
  compact?: boolean;
}

/**
 * Minimal BriefReady mark: scattered angular fragments resolving into a
 * structured, verified frame with a luminous lavender-violet keystone node.
 */
export function BriefReadyMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-7 w-7 shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="br-prism" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A99AF7" />
          <stop offset="55%" stopColor="#C9A8FF" />
          <stop offset="100%" stopColor="#DDA8F5" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="8"
        fill="#FFFFFF"
        stroke="#E4E2EF"
        strokeWidth="1.25"
      />
      {/* Left incoming scattered dots */}
      <circle cx="8.5" cy="11" r="1.5" fill="#A99AF7" opacity="0.65" />
      <circle cx="7.5" cy="16.5" r="1.25" fill="#DDA8F5" opacity="0.85" />
      <circle cx="9.5" cy="21.5" r="1.5" fill="#111111" opacity="0.28" />
      {/* Structured lines converging to frame */}
      <path
        d="M13 10.5H23.5M13 16H21.5M13 21.5H18.5"
        stroke="#111111"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Luminous verified anchor node */}
      <circle cx="22.5" cy="21.5" r="2.75" fill="url(#br-prism)" />
    </svg>
  );
}

export function BriefReadyLogo({ href = '/', className, compact = false }: LogoProps) {
  const inner = (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <BriefReadyMark />
      {!compact && (
        <span className="font-display text-[17px] font-bold tracking-[-0.03em] text-[#111111]">
          BriefReady
        </span>
      )}
    </span>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="inline-flex items-center rounded-lg focus-visible:outline-2">
      {inner}
    </Link>
  );
}
