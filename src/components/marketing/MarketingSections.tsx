'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  EyeOff,
  FileQuestion,
  HelpCircle,
  Layers,
  Lock,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const MISSING_CHIPS = [
  {
    label: 'Pages?',
    risk: 'Is this a 1-page storefront or a 12-page multi-collection brand site?',
  },
  {
    label: 'Features?',
    risk: 'Does checkout need Stripe, guest checkout, discount codes, or inventory sync?',
  },
  {
    label: 'Design preferences?',
    risk: 'Does "modern" mean editorial monochrome, warm organic, or bold typography?',
  },
  {
    label: 'Deadline?',
    risk: 'Does "quickly" mean 10 days or 6 weeks? Without a date, estimates break.',
  },
  {
    label: 'Content?',
    risk: 'Who provides copy, product photography, logos, and legal policies?',
  },
  {
    label: 'Definition of done?',
    risk: 'What exact milestone or sign-off completes the contract without scope creep?',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Paste the request',
    summary: 'Store the exact client message verbatim in an immutable, read-only record.',
    previewTitle: 'Original Client Request (Locked)',
    previewBody:
      '"Build me a modern website quickly. We sell handmade candles and need an online shop with a product page and checkout."',
    badge: 'Source of Truth Preserved',
  },
  {
    num: '02',
    title: 'Analyse the requirements',
    summary:
      'AI + deterministic vague-term scanner split Confirmed facts from Unclear phrases and Missing decisions.',
    previewTitle: 'Verified Analysis v1',
    previewBody:
      '2 Confirmed items with exact verified quotes · 2 Unclear terms ("modern", "quickly") · 5 Missing decisions flagged without guessing.',
    badge: 'Quote Verification Active',
  },
  {
    num: '03',
    title: 'Clarify with the client',
    summary:
      'Publish prioritized, jargon-free questions via a private client portal link.',
    previewTitle: 'Client Portal · Q&A Thread',
    previewBody:
      'Client answered Launch Date ("May 15") and Page Count ("5 pages"). AI re-analyses v2 and highlights exact diffs.',
    badge: 'Source-Linked Answers',
  },
  {
    num: '04',
    title: 'Confirm the project scope',
    summary:
      'Review the living Project Brief and collect formal developer + client sign-off on an immutable version.',
    previewTitle: 'Project Brief v1 · Approved',
    previewBody:
      'Deliverables, Timeline, Content Ownership, and Definition of Done locked. Post-approval changes create v2.',
    badge: 'Dual Approval Recorded',
  },
  {
    num: '05',
    title: 'Track project delivery',
    summary:
      'Manage tasks, milestones, shared files, and live completion percentages calculated from real task records.',
    previewTitle: 'Delivery Progress · 75%',
    previewBody:
      '3 of 4 milestones completed · Product gallery & checkout assets shared securely with client.',
    badge: 'Live Progress Telemetry',
  },
];

export function MarketingSections({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [activeMissing, setActiveMissing] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [collabLens, setCollabLens] = useState<'developer' | 'client'>('developer');
  const [demoTasks, setDemoTasks] = useState([
    { id: '1', title: 'Wireframes & visual direction', milestone: true, done: true },
    { id: '2', title: 'Product catalog & cart logic', milestone: true, done: true },
    { id: '3', title: 'Checkout integration & testing', milestone: false, done: false },
    { id: '4', title: 'Content handoff & launch checklist', milestone: true, done: false },
  ]);

  const completedDemo = demoTasks.filter((t) => t.done).length;
  const demoProgress = Math.round((completedDemo / demoTasks.length) * 100);

  return (
    <div className="space-y-24 pb-24 sm:space-y-32 sm:pb-32">
      {/* SECTION 1: THE PROBLEM */}
      <section id="problem" className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
              01 · The Problem
            </p>
            <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.03em] text-[#111111] sm:text-4xl">
              One vague message can create weeks of confusion.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#666670]">
              When projects begin from an ambiguous message, developers guess
              unstated expectations while clients assume everything is included.
              Click any question mark to see the hidden risk.
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="studio-card rounded-3xl p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-[#EFEFF5] pb-4">
                <span className="text-xs font-semibold text-[#777777]">
                  Typical Client Message
                </span>
                <span className="rounded-full bg-[#FFF1F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#9F1239]">
                  6 unstated decisions
                </span>
              </div>

              <div className="mt-5 rounded-2xl border border-[#ECEAF4] bg-[#FAFAFD] p-5">
                <p className="font-display text-lg font-semibold text-[#111111] sm:text-xl">
                  “Build me a{' '}
                  <span className="rounded-md bg-[#FFF3CD] px-1.5 py-0.5 text-[#8A5300]">
                    modern
                  </span>{' '}
                  website{' '}
                  <span className="rounded-md bg-[#FFF3CD] px-1.5 py-0.5 text-[#8A5300]">
                    quickly
                  </span>
                  .”
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {MISSING_CHIPS.map((chip, idx) => {
                  const active = activeMissing === idx;
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setActiveMissing(idx)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer',
                        active
                          ? 'border-[#A99AF7] bg-[#E9DDFB] text-[#281E4B]'
                          : 'border-[#E6E6EF] bg-white text-[#55555E] hover:border-[#C9A8FF]'
                      )}
                    >
                      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{chip.label}</span>
                    </button>
                  );
                })}
              </div>

              <motion.div
                key={activeMissing}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="mt-4 rounded-xl border border-[#EFEAFD] bg-[#F8F5FE] px-4 py-3 text-sm text-[#35295E]"
              >
                <span className="font-semibold">
                  {MISSING_CHIPS[activeMissing].label}
                </span>{' '}
                {MISSING_CHIPS[activeMissing].risk}
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: HOW BRIEFREADY WORKS */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
            02 · Workflow
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.03em] text-[#111111] sm:text-4xl">
            From raw message to agreed delivery in five structured steps.
          </h2>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-6">
            {WORKFLOW_STEPS.map((step, i) => {
              const selected = activeStep === i;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(i)}
                  className={cn(
                    'flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition cursor-pointer',
                    selected
                      ? 'border-[#C9A8FF] bg-white shadow-[0_12px_32px_-16px_rgba(169,154,247,0.35)]'
                      : 'border-[#EAEAEF] bg-white/70 hover:border-[#D5CDF7] hover:bg-white'
                  )}
                >
                  <span
                    className={cn(
                      'font-mono flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold',
                      selected
                        ? 'bg-[#111111] text-white'
                        : 'bg-[#F3F1FB] text-[#5C499B]'
                    )}
                  >
                    {step.num}
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#111111]">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#6B6B76]">{step.summary}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-6">
            <div className="studio-card sticky top-24 flex h-full flex-col justify-between rounded-3xl p-6 sm:p-8">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#7E6BC4]">
                    STEP {WORKFLOW_STEPS[activeStep].num}
                  </span>
                  <span className="rounded-full border border-[#DFCEF9] bg-[#F4EEFE] px-3 py-0.5 text-[11px] font-semibold text-[#4D348B]">
                    {WORKFLOW_STEPS[activeStep].badge}
                  </span>
                </div>

                <h3 className="font-display mt-5 text-2xl font-bold text-[#111111]">
                  {WORKFLOW_STEPS[activeStep].previewTitle}
                </h3>

                <div className="mt-4 rounded-2xl border border-[#ECECF3] bg-[#FAFAFC] p-5">
                  <p className="text-sm leading-relaxed text-[#2C2C34]">
                    {WORKFLOW_STEPS[activeStep].previewBody}
                  </p>
                </div>
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-[#EFEFF5] pt-5 text-xs text-[#777777]">
                <span>Every version and approval is preserved</span>
                <span className="font-mono font-semibold text-[#111111]">
                  Audit-Ready
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: AI INTELLIGENCE */}
      <section id="features" className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
            03 · AI Trust & Quote Verification
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.03em] text-[#111111] sm:text-4xl">
            No guessing. Every requirement earns its status.
          </h2>
          <p className="mt-3 text-base text-[#666670]">
            Server-side verification checks every AI quote against the real
            source text. Unverified claims are blocked from becoming Confirmed.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {/* Confirmed Card — Sharp Emerald Left Rail */}
          <div className="studio-card studio-card-hover relative overflow-hidden rounded-2xl p-6">
            <div className="absolute inset-x-0 top-0 h-1 bg-[#15803D]" />
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#15803D]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                CONFIRMED
              </span>
              <span className="font-mono text-[11px] text-[#15803D]">
                100% Quote-Verified
              </span>
            </div>
            <p className="mt-3 text-sm font-medium text-[#111111]">
              Information explicitly stated by the client.
            </p>
            <div className="mt-5 rounded-xl border border-[#D4F4E1] bg-[#F5FBF7] p-3.5">
              <p className="text-xs font-semibold text-[#111111]">
                Online shop with product page and checkout
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-[#15803D]">
                Source quote: “need an online shop with a product page and checkout”
              </p>
            </div>
          </div>

          {/* Unclear Card — Amber Scanner Treatment */}
          <div className="studio-card studio-card-hover relative overflow-hidden rounded-2xl p-6">
            <div className="absolute inset-x-0 top-0 h-1 bg-[#D97706]" />
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9A5B04]">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                UNCLEAR
              </span>
              <span className="font-mono text-[11px] text-[#9A5B04]">
                AI + Local Scanner
              </span>
            </div>
            <p className="mt-3 text-sm font-medium text-[#111111]">
              Information that needs interpretation or clarification.
            </p>
            <div className="mt-5 space-y-2">
              {['“modern”', '“quickly”', '“attractive”'].map((phrase) => (
                <div
                  key={phrase}
                  className="flex items-center justify-between rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-[#9A5B04]">{phrase}</span>
                  <span className="text-[#78550A]">→ Becomes question</span>
                </div>
              ))}
            </div>
          </div>

          {/* Missing Card — Rose Structured Checklist */}
          <div className="studio-card studio-card-hover relative overflow-hidden rounded-2xl p-6">
            <div className="absolute inset-x-0 top-0 h-1 bg-[#BE123C]" />
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#9F1239]">
                <FileQuestion className="h-4 w-4" aria-hidden="true" />
                MISSING
              </span>
              <span className="font-mono text-[11px] text-[#9F1239]">
                Zero Fabricated Quotes
              </span>
            </div>
            <p className="mt-3 text-sm font-medium text-[#111111]">
              Important decisions that have not been provided.
            </p>
            <ul className="mt-5 space-y-2 text-xs text-[#3F3F46]">
              {[
                'Number of pages (High priority)',
                'Target launch deadline (High)',
                'Definition of done (High)',
                'Budget range (Medium)',
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 rounded-lg border border-[#FECDD3]/70 bg-[#FFF5F6] px-3 py-2 font-medium text-[#9F1239]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#BE123C]" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION 4: COLLABORATION (FOR FREELANCERS & CLIENTS) */}
      <section id="for-freelancers" className="mx-auto max-w-6xl px-4 sm:px-6">
        <div id="for-clients" className="studio-card rounded-3xl p-6 sm:p-10">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#EFEFF5] pb-6">
            <div className="max-w-xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
                04 · Shared Context, Separated Boundaries
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-[-0.03em] text-[#111111]">
                Built for both freelancers and clients.
              </h2>
              <p className="mt-2 text-sm text-[#666670]">
                Clarification threads connect directly to requirements and brief
                approvals—while developer-only architecture notes never leak to
                the client portal.
              </p>
            </div>

            <div
              className="inline-flex rounded-xl border border-[#E4E4EE] bg-[#FAFAFC] p-1"
              role="group"
              aria-label="Preview perspective switcher"
            >
              <button
                type="button"
                onClick={() => setCollabLens('developer')}
                className={cn(
                  'rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer',
                  collabLens === 'developer'
                    ? 'bg-[#111111] text-white'
                    : 'text-[#666670] hover:text-[#111111]'
                )}
              >
                Developer Workspace
              </button>
              <button
                type="button"
                onClick={() => setCollabLens('client')}
                className={cn(
                  'rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer',
                  collabLens === 'client'
                    ? 'bg-[#111111] text-white'
                    : 'text-[#666670] hover:text-[#111111]'
                )}
              >
                Client Portal
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Project-Specific Conversation */}
            <div className="space-y-3 lg:col-span-7">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#777777]">
                <MessageSquareText className="h-4 w-4 text-[#A99AF7]" aria-hidden="true" />
                Requirement-Linked Conversation
              </div>

              <div className="rounded-2xl border border-[#ECECF4] bg-[#FAFAFC] p-4">
                <div className="flex items-center justify-between text-xs text-[#777777]">
                  <span className="font-semibold text-[#111111]">
                    Published Question · High Priority
                  </span>
                  <span className="font-mono">Ref: Deadline & Pages</span>
                </div>
                <p className="mt-1.5 text-sm font-medium text-[#111111]">
                  How many pages are needed at launch, and what is the target go-live date?
                </p>
              </div>

              <div className="rounded-2xl border border-[#E4DAF9] bg-[#F7F3FE] p-4">
                <div className="flex items-center justify-between text-xs text-[#594497]">
                  <span className="font-semibold">Client Answer · Saved with source</span>
                  <span className="font-mono">Maya (Client) · Today 2:14 PM</span>
                </div>
                <p className="mt-1.5 text-sm text-[#111111]">
                  We need 5 pages: Home, Shop, Product Details, About, and Contact. Launch goal is May 15.
                </p>
              </div>

              {collabLens === 'developer' ? (
                <div className="rounded-2xl border border-dashed border-[#D5CBEF] bg-white p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#5C469C]">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Developer-Only Technical Note (Hidden from client)
                    </span>
                    <span className="font-mono text-[11px] text-[#777777]">Internal</span>
                  </div>
                  <p className="mt-1.5 text-sm text-[#55555E]">
                    Recommend Next.js + Stripe Checkout after client signs off on v1 brief.
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 rounded-2xl border border-[#ECECF4] bg-white px-4 py-3 text-xs text-[#777777]">
                  <EyeOff className="h-4 w-4 shrink-0 text-[#A99AF7]" aria-hidden="true" />
                  <span>
                    Internal developer drafts & technical notes are strictly redacted in the Client Portal.
                  </span>
                </div>
              )}
            </div>

            {/* Scope Approval Card */}
            <div className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-2xl border border-[#ECECF4] bg-white p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#111111]">
                      <ClipboardCheck className="h-4 w-4 text-[#A99AF7]" aria-hidden="true" />
                      Scope Approval
                    </span>
                    <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                      Brief v1
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-[#55555E]">
                    Both developer and client review the exact snapshot before work begins. Once approved, that version becomes immutable.
                  </p>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between rounded-xl border border-[#E8F5EC] bg-[#F6FCF8] px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-[#111111]">Developer Sign-off</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                        <Check className="h-3.5 w-3.5" /> Approved
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-[#E8F5EC] bg-[#F6FCF8] px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-[#111111]">Client Sign-off</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#15803D]">
                        <Check className="h-3.5 w-3.5" /> Approved
                      </span>
                    </div>
                  </div>
                </div>

                <p className="mt-4 border-t border-[#F1F0F6] pt-3 text-xs text-[#777777]">
                  Any new requirement after approval creates v2 and requires fresh sign-off.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: PROJECT PROGRESS */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
              05 · Delivery Tracking
            </p>
            <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.03em] text-[#111111]">
              Real progress from real task records.
            </h2>
            <p className="mt-3 text-base text-[#666670]">
              Toggle tasks below to preview how BriefReady computes live
              milestone progress—keeping build execution separate from client
              scope approvals.
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="studio-card rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#777777]">
                    Interactive Delivery Preview
                  </p>
                  <p className="font-display mt-0.5 text-lg font-bold text-[#111111]">
                    {completedDemo} of {demoTasks.length} tasks completed
                  </p>
                </div>
                <span className="font-mono text-xl font-bold text-[#111111]">
                  {demoProgress}%
                </span>
              </div>

              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EFEAFD]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${demoProgress}%`,
                    background: 'linear-gradient(90deg, #A99AF7, #DDA8F5)',
                  }}
                />
              </div>

              <div className="mt-5 space-y-2">
                {demoTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() =>
                      setDemoTasks((prev) =>
                        prev.map((item) =>
                          item.id === t.id ? { ...item, done: !item.done } : item
                        )
                      )
                    }
                    className="flex w-full items-center justify-between rounded-xl border border-[#ECECF4] bg-[#FAFAFC] px-4 py-3 text-left transition hover:border-[#C9A8FF] cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded-md border text-xs',
                          t.done
                            ? 'border-[#15803D] bg-[#15803D] text-white'
                            : 'border-[#CFCFD9] bg-white'
                        )}
                      >
                        {t.done && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span
                        className={cn(
                          'text-sm font-medium',
                          t.done ? 'text-[#777777] line-through' : 'text-[#111111]'
                        )}
                      >
                        {t.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {t.milestone && (
                        <span className="rounded-full bg-[#E9DDFB] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#4D348B]">
                          Milestone
                        </span>
                      )}
                      <span className="text-xs font-medium text-[#777777]">
                        {t.done ? 'Completed' : 'Pending'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: WHY BRIEFREADY */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
            06 · Why BriefReady
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-[-0.03em] text-[#111111]">
            General tools handle fragments. BriefReady connects the whole scope lifecycle.
          </h2>
          <p className="mt-3 text-base text-[#666670]">
            Chat apps and AI assistants are useful individually—but stitching
            evidence, client answers, brief revisions, and delivery across four
            disconnected tools causes assumptions to slip through.
          </p>
        </div>

        <div className="studio-card mt-8 overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#EFEFF5] bg-[#FAFAFC]">
                  <th className="px-5 py-4 font-semibold text-[#111111]">Workflow Area</th>
                  <th className="px-5 py-4 font-semibold text-[#777777]">
                    Scattered Chat + Manual Docs
                  </th>
                  <th className="px-5 py-4 font-semibold text-[#4D348B]">
                    BriefReady Workspace
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F0F6]">
                {[
                  [
                    'Original Request',
                    'Buried in chat history; easy to misremember or paraphrase.',
                    'Stored permanently read-only as source of truth.',
                  ],
                  [
                    'AI Requirement Extraction',
                    'Ad-hoc summaries can invent unstated assumptions.',
                    'Server-verified exact quotes; unverified claims blocked.',
                  ],
                  [
                    'Client Clarification',
                    'Questions & answers get lost across emails and DMs.',
                    'Prioritized Q&A portal linked directly to requirement IDs.',
                  ],
                  [
                    'Scope & Approvals',
                    'Informal "looks good" messages with no version lock.',
                    'Dual sign-off on exact brief snapshots; edits spawn v(n+1).',
                  ],
                  [
                    'Delivery & Files',
                    'Separate spreadsheet + shared drive links.',
                    'Real task progress, milestones, and permissioned files in one place.',
                  ],
                ].map(([area, scattered, unified]) => (
                  <tr key={area}>
                    <td className="px-5 py-4 font-semibold text-[#111111]">{area}</td>
                    <td className="px-5 py-4 text-[#777777]">{scattered}</td>
                    <td className="px-5 py-4 font-medium text-[#111111]">{unified}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 7: FINAL CTA */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-[#E5DDF9] bg-white px-6 py-14 text-center shadow-[0_24px_60px_-32px_rgba(169,154,247,0.35)] sm:px-12 sm:py-16">
          <div className="hero-ambient pointer-events-none absolute inset-0 opacity-70" />
          <div className="relative mx-auto max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E4DAF8] bg-white px-3.5 py-1 text-xs font-semibold text-[#5C459C]">
              <Sparkles className="h-3.5 w-3.5 text-[#A99AF7]" aria-hidden="true" />
              Ready for real client projects
            </span>
            <h2 className="font-display mt-4 text-3xl font-extrabold tracking-[-0.03em] text-[#111111] sm:text-4xl">
              Start every project with clarity.
            </h2>
            <p className="mt-3 text-base text-[#666670]">
              Create a project, verify your first client request, and agree on
              the exact scope before writing a line of production code.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href={isAuthenticated ? '/dashboard/projects/new' : '/register'}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#111111] px-6 text-sm font-semibold text-white transition hover:bg-[#262626]"
              >
                <span>Create your first project</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#E0E0EA] bg-white px-5 text-sm font-semibold text-[#111111] transition hover:border-[#C9A8FF]"
              >
                <Layers className="h-4 w-4 text-[#7E6BC4]" aria-hidden="true" />
                <span>Sign in to workspace</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
