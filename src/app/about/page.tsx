import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/marketing/Navbar';
import { Footer } from '@/components/marketing/Footer';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
          About BriefReady
        </p>
        <h1 className="font-display mt-3 text-4xl font-extrabold tracking-[-0.03em] text-[#111111]">
          No guessing. No hidden assumptions.
        </h1>
        <p className="mt-5 text-base leading-relaxed text-[#55555E]">
          BriefReady is an AI-powered requirement clarification and
          client–developer collaboration workspace built for freelancers and
          small development teams. Instead of translating vague requests by
          memory, BriefReady anchors every confirmed requirement to a verified
          source quote, turns uncertainty into prioritized client questions, and
          records immutable scope approvals before delivery begins.
        </p>

        <div className="studio-card mt-8 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#111111]">
            Core Engineering Principles
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-[#55555E]">
            <li>Original client requests remain permanently read-only.</li>
            <li>
              Every confirmed requirement is verified server-side against an
              exact source quote before it can be confirmed.
            </li>
            <li>
              Unclear wording is caught by both AI analysis and a deterministic
              local scanner.
            </li>
            <li>
              Developer-only technical recommendations stay separate from client
              views.
            </li>
            <li>
              Approved project brief versions are frozen; post-approval scope
              edits create a new version requiring fresh agreement.
            </li>
          </ul>
        </div>

        <div className="mt-8">
          <Link
            href="/register"
            className="inline-flex h-11 items-center rounded-xl bg-[#111111] px-5 text-sm font-semibold text-white"
          >
            Create your workspace
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
