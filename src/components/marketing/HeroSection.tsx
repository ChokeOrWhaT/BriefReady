import React from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { HeroShowreel } from './HeroShowreel';

export function HeroSection({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <section
      id="top"
      className="relative overflow-hidden pb-16 pt-10 sm:pb-24 sm:pt-14 lg:pt-20"
    >
      {/* Selective hero ambient gradient */}
      <div className="hero-ambient pointer-events-none absolute inset-0 -z-10" />

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10">
        {/* Editorial Left Copy */}
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E4DDF8] bg-white/90 px-3.5 py-1 text-xs font-medium text-[#52437E] shadow-2xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#A99AF7]" />
            <span>Evidence-first project scoping</span>
          </div>

          <h1 className="font-display mt-5 text-[2.35rem] font-extrabold leading-[1.06] tracking-[-0.035em] text-[#111111] sm:text-5xl lg:text-[3.35rem]">
            Turn vague requests into clear projects.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5F5F68] sm:text-[17.5px]">
            Stop guessing what your clients want. BriefReady transforms unclear
            project requests into structured requirements, meaningful conversations
            and agreed project scopes.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href={isAuthenticated ? '/dashboard/projects/new' : '/register'}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#111111] px-6 text-sm font-semibold text-white shadow-[0_10px_28px_-10px_rgba(17,17,17,0.5)] transition hover:bg-[#242429]"
            >
              <span>Start a project</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="/#how-it-works"
              className="inline-flex h-12 items-center rounded-xl border border-[#DFDFE9] bg-white px-5 text-sm font-semibold text-[#111111] transition hover:border-[#C9A8FF] hover:bg-[#FAF9FE]"
            >
              Explore how it works
            </Link>
          </div>

          <p className="mt-6 inline-flex items-center gap-2 text-xs font-medium tracking-wide text-[#777777]">
            <ShieldCheck className="h-4 w-4 text-[#A99AF7]" aria-hidden="true" />
            <span>Less confusion. Clearer expectations. Better collaboration.</span>
          </p>
        </div>

        {/* 15-Second Looping Motion Showreel */}
        <div className="lg:col-span-6">
          <HeroShowreel />
        </div>
      </div>
    </section>
  );
}
