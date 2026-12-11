'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  FileQuestion,
  MessageSquare,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';

interface Beat {
  id: number;
  label: string;
  startSec: number;
}

const BEATS: Beat[] = [
  { id: 0, label: '01 · Vague', startSec: 0 },
  { id: 1, label: '02 · Prism', startSec: 3 },
  { id: 2, label: '03 · Extract', startSec: 6 },
  { id: 3, label: '04 · Clarify', startSec: 9 },
  { id: 4, label: '05 · Scope', startSec: 12 },
];

const VAGUE_FRAGMENTS = [
  { text: '"Modern"', x: -118, y: -64, rotate: -6, delay: 0.05 },
  { text: '"Quickly"', x: 105, y: -56, rotate: 5, delay: 0.12 },
  { text: '"Something attractive"', x: -72, y: 54, rotate: 3, delay: 0.18 },
  { text: '"User-friendly"', x: 96, y: 66, rotate: -4, delay: 0.24 },
];

/**
 * 15-second seamless storyboard showreel engineered for zero main-thread lag:
 * - React state ONLY updates when crossing a 3-second beat boundary (once every 3s, never 60fps).
 * - Time display updates via direct DOM ref textContent at 4Hz.
 * - Prism rotation uses GPU CSS transform animation.
 */
export function HeroShowreel() {
  const prefersReducedMotion = useReducedMotion();
  const [playing, setPlaying] = useState(true);
  const [activeBeat, setActiveBeat] = useState<number>(prefersReducedMotion ? 4 : 0);
  const [answerVisible, setAnswerVisible] = useState<boolean>(false);

  const elapsedRef = useRef<number>(prefersReducedMotion ? 12800 : 800);
  const timeReadoutRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (prefersReducedMotion) {
      setPlaying(false);
      setActiveBeat(4);
      setAnswerVisible(true);
      if (timeReadoutRef.current) timeReadoutRef.current.textContent = '12.8s / 15.0s';
      return;
    }
    if (!playing) return;

    const STEP_MS = 250;
    const id = window.setInterval(() => {
      const next = (elapsedRef.current + STEP_MS) % 15000;
      elapsedRef.current = next;
      const sec = next / 1000;
      const beat = sec < 3 ? 0 : sec < 6 ? 1 : sec < 9 ? 2 : sec < 12 ? 3 : 4;
      setActiveBeat((prev) => (prev === beat ? prev : beat));
      const ansOn = sec >= 9.6 && sec < 12.2;
      setAnswerVisible((prev) => (prev === ansOn ? prev : ansOn));
      if (timeReadoutRef.current) {
        timeReadoutRef.current.textContent = `${sec.toFixed(1)}s / 15.0s`;
      }
    }, STEP_MS);

    return () => window.clearInterval(id);
  }, [playing, prefersReducedMotion]);

  const jumpToBeat = (beatIndex: number) => {
    const targetMs = BEATS[beatIndex].startSec * 1000 + 400;
    elapsedRef.current = targetMs;
    setActiveBeat(beatIndex);
    setAnswerVisible(beatIndex === 3);
    if (timeReadoutRef.current) {
      timeReadoutRef.current.textContent = `${(targetMs / 1000).toFixed(1)}s / 15.0s`;
    }
  };

  const showPrism = activeBeat >= 1;
  const pullToCenter = activeBeat === 1;
  const showVaguePhase = activeBeat <= 1;
  const showStructuredCards = activeBeat === 2;
  const showConversation = activeBeat === 3;
  const showDashboard = activeBeat === 4;

  return (
    <div
      className="relative mx-auto w-full max-w-[600px] select-none"
      aria-label="BriefReady 15-second product workflow showreel"
    >
      <div className="relative overflow-hidden rounded-[26px] border border-[#E6E3F2] bg-white shadow-[0_24px_65px_-28px_rgba(88,68,166,0.22),0_4px_18px_-6px_rgba(17,17,17,0.05)]">
        {/* Top studio stage bar */}
        <div className="flex items-center justify-between border-b border-[#F1F0F6] bg-[#FCFCFE] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#C9A8FF]" />
            <span className="font-mono text-[11px] font-medium tracking-tight text-[#6E6E78]">
              BRIEFREADY ENGINE · {BEATS[activeBeat].label}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span ref={timeReadoutRef} className="font-mono text-[11px] text-[#8E8E98]">
              0.8s / 15.0s
            </span>
            {!prefersReducedMotion && (
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? 'Pause animation' : 'Play animation'}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#E5E5EF] bg-white text-[#111111] transition hover:border-[#C9A8FF] cursor-pointer"
              >
                {playing ? (
                  <Pause className="h-3 w-3" />
                ) : (
                  <Play className="h-3 w-3" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Main Stage */}
        <div
          className="relative h-[380px] sm:h-[420px] w-full overflow-hidden bg-gradient-to-b from-[#FFFFFF] via-[#FCFBFF] to-[#F8F6FE]"
          style={{ perspective: '1000px' }}
        >
          {/* Architectural coordinate dot grid */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.45]"
            style={{
              backgroundImage: 'radial-gradient(#D9D5EC 1px, transparent 1px)',
              backgroundSize: '22px 22px',
            }}
          />

          {/* Radial aura (no heavy CSS blur filter) */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-700"
            style={{
              opacity: showPrism ? 0.9 : 0.3,
              transform: `translate(-50%, -50%) scale(${showPrism ? 1.08 : 0.78})`,
              background:
                'radial-gradient(circle, rgba(201,168,255,0.34) 0%, rgba(221,168,245,0.20) 45%, rgba(255,255,255,0) 72%)',
            }}
          />

          <div className="relative flex h-full w-full items-center justify-center">
            {/* Central Luminous Glass Ring (GPU CSS spin) */}
            <motion.div
              animate={{
                opacity: showPrism ? 1 : 0,
                scale: showDashboard ? 0.54 : showPrism ? 1 : 0.65,
                y: showDashboard ? -105 : 0,
              }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute z-10 flex items-center justify-center"
            >
              <svg
                viewBox="0 0 220 220"
                className="h-44 w-44 sm:h-52 sm:w-52"
                style={{
                  animation:
                    playing && !prefersReducedMotion
                      ? 'spin 15s linear infinite'
                      : undefined,
                }}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="glassRingA" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#A99AF7" stopOpacity="0.92" />
                    <stop offset="50%" stopColor="#C9A8FF" stopOpacity="0.72" />
                    <stop offset="100%" stopColor="#DDA8F5" stopOpacity="0.95" />
                  </linearGradient>
                  <linearGradient id="glassRingB" x1="100%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
                    <stop offset="45%" stopColor="#E9DDFB" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#C9A8FF" stopOpacity="0.78" />
                  </linearGradient>
                </defs>
                <circle
                  cx="110"
                  cy="110"
                  r="76"
                  fill="none"
                  stroke="url(#glassRingA)"
                  strokeWidth="22"
                  strokeLinecap="round"
                  strokeDasharray="340 140"
                />
                <circle
                  cx="110"
                  cy="110"
                  r="64"
                  fill="none"
                  stroke="url(#glassRingB)"
                  strokeWidth="8"
                  strokeDasharray="190 95"
                />
                <ellipse
                  cx="110"
                  cy="110"
                  rx="86"
                  ry="38"
                  transform="rotate(-24 110 110)"
                  fill="none"
                  stroke="rgba(255,255,255,0.85)"
                  strokeWidth="2"
                />
                <circle
                  cx="110"
                  cy="110"
                  r="30"
                  fill="rgba(255,255,255,0.72)"
                  stroke="#E5DCF9"
                  strokeWidth="1.5"
                />
                <circle cx="110" cy="110" r="8" fill="#A99AF7" />
              </svg>
            </motion.div>

            {/* Connecting SVG Lines for Beat 3 */}
            {showStructuredCards && (
              <svg
                viewBox="0 0 560 380"
                className="pointer-events-none absolute inset-0 z-10 h-full w-full opacity-75"
                aria-hidden="true"
              >
                <motion.path
                  d="M280 190 C220 140, 175 112, 130 98"
                  stroke="#A99AF7"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  fill="none"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55 }}
                />
                <motion.path
                  d="M280 190 C345 140, 385 112, 430 98"
                  stroke="#E5B85C"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  fill="none"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55, delay: 0.08 }}
                />
                <motion.path
                  d="M280 190 C280 248, 280 278, 280 296"
                  stroke="#E1708F"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  fill="none"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.55, delay: 0.16 }}
                />
              </svg>
            )}

            {/* BEAT 1 & 2: Floating Vague Words converging toward center */}
            {showVaguePhase && (
              <motion.div
                key="vague-phase"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35 }}
                className="relative z-20 flex items-center justify-center"
              >
                <motion.div
                  animate={{
                    y: pullToCenter ? 0 : -118,
                    scale: pullToCenter ? 0.85 : 1,
                    opacity: pullToCenter ? 0.32 : 1,
                  }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute w-[280px] sm:w-[330px] rounded-2xl border border-[#EAE8F2] bg-white px-4 py-2.5 text-center shadow-sm"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8C8C98]">
                    Incoming Client Message
                  </p>
                  <p className="mt-0.5 text-xs sm:text-[13px] font-medium text-[#111111]">
                    “Build me a modern e-commerce website quickly.”
                  </p>
                </motion.div>

                {VAGUE_FRAGMENTS.map((frag) => (
                  <motion.div
                    key={frag.text}
                    initial={{ opacity: 0, x: frag.x * 1.1, y: frag.y * 1.1, scale: 0.9 }}
                    animate={{
                      opacity: pullToCenter ? 0.15 : 1,
                      x: pullToCenter ? 0 : frag.x,
                      y: pullToCenter ? 0 : frag.y,
                      rotate: pullToCenter ? 0 : frag.rotate,
                      scale: pullToCenter ? 0.55 : 1,
                    }}
                    transition={{
                      duration: 0.8,
                      delay: pullToCenter ? 0 : frag.delay,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="absolute rounded-full border border-[#E5DAF8] bg-white px-3.5 py-1.5 text-xs sm:text-[13px] font-medium text-[#52437E] shadow-sm"
                  >
                    {frag.text}
                  </motion.div>
                ))}
              </motion.div>
            )}

            {/* BEAT 3: Floating Extracted Requirement Cards */}
            {showStructuredCards && (
              <motion.div
                key="cards-phase"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35 }}
                className="absolute inset-0 z-20 p-4 sm:p-6"
              >
                <motion.div
                  initial={{ opacity: 0, x: -16, y: -10, scale: 0.94 }}
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="w-[215px] sm:w-[242px] rounded-2xl border border-[#CBEFD8] bg-white p-3 shadow-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#15803D]">
                      <CheckCircle2 className="h-3 w-3" /> Confirmed
                    </span>
                    <span className="font-mono text-[10px] text-[#15803D]">Verified ✓</span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-[#111111]">
                    Online candle shop + checkout
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#6B7280] line-clamp-1">
                    Quote: “product page and checkout”
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 16, y: -10, scale: 0.94 }}
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                  className="ml-auto mt-2 sm:mt-0 sm:absolute sm:right-6 sm:top-6 w-[205px] sm:w-[228px] rounded-2xl border border-[#FDE68A] bg-white p-3 shadow-md"
                >
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#9A5B04]">
                    <AlertTriangle className="h-3 w-3" /> Unclear wording
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-[#111111]">
                    “Modern” · “Quickly”
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#777777]">
                    Flagged by local scanner → Question drafted
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 18, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.45, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="mx-auto mt-24 sm:mt-0 sm:absolute sm:bottom-5 sm:left-1/2 sm:-translate-x-1/2 w-[250px] sm:w-[290px] rounded-2xl border border-[#FECDD3] bg-white p-3 shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#9F1239]">
                      <FileQuestion className="h-3 w-3" /> Missing Decisions
                    </span>
                    <span className="text-[10px] font-medium text-[#9F1239]">No guessing</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {['Page count?', 'Target launch?', 'Content owner?'].map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-[#FFF1F2] px-2 py-0.5 text-[11px] font-medium text-[#9F1239]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}

            {/* BEAT 4: Client Conversation -> Answer -> Brief Structured */}
            {showConversation && (
              <motion.div
                key="qa-phase"
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-30 mx-4 w-full max-w-[440px] rounded-2xl border border-[#DFD6F7] bg-white p-4 shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-[#F1F0F6] pb-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111]">
                    <MessageSquare className="h-3.5 w-3.5 text-[#A99AF7]" />
                    Client Clarification · Q#1
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors duration-300 ${
                      answerVisible
                        ? 'bg-[#ECFDF5] text-[#15803D]'
                        : 'bg-[#FFFBEB] text-[#9A5B04]'
                    }`}
                  >
                    {answerVisible ? 'Verified & Confirmed ✓' : 'Awaiting Client'}
                  </span>
                </div>

                <p className="mt-2.5 text-xs font-medium text-[#55555E]">
                  “How many pages do you need, and what is your launch deadline?”
                </p>

                <motion.div
                  animate={{ opacity: answerVisible ? 1 : 0.35, y: answerVisible ? 0 : 4 }}
                  transition={{ duration: 0.35 }}
                  className="mt-2.5 rounded-xl border border-[#E9DDFB] bg-[#F8F5FE] p-2.5"
                >
                  <p className="text-[10px] font-semibold text-[#5C459C]">
                    Client Reply · Evidence Recorded
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#111111]">
                    “5 pages (Home, Shop, Product, About, Contact) by May 15. Minimal warm cream theme.”
                  </p>
                </motion.div>

                <motion.div
                  animate={{ opacity: answerVisible ? 1 : 0 }}
                  transition={{ duration: 0.35 }}
                  className="mt-2.5 flex items-center justify-between rounded-xl bg-[#111111] px-3 py-2 text-[11px] text-white"
                >
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Sparkles className="h-3.5 w-3.5 text-[#DDA8F5]" />
                    Brief v1 updated · Analysis v2 diff verified
                  </span>
                  <span className="font-mono text-[10px] text-[#C9A8FF]">+3 confirmed</span>
                </motion.div>
              </motion.div>
            )}

            {/* BEAT 5: Clean Project Dashboard & Delivery Progress */}
            {showDashboard && (
              <motion.div
                key="dashboard-phase"
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-30 mx-4 mt-14 w-full max-w-[460px] rounded-2xl border border-[#E5E2F2] bg-white p-4 shadow-xl"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#777777]">
                      Agreed Project Scope · v1 Locked
                    </p>
                    <h4 className="font-display text-sm font-bold text-[#111111]">
                      Candle Shop E-Commerce Build
                    </h4>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                    <CheckCircle2 className="h-3 w-3" /> Both Approved
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[
                    { k: 'Confirmed', v: '6 verified' },
                    { k: 'Open Qs', v: '0 pending' },
                    { k: 'Deadline', v: 'May 15' },
                  ].map((stat) => (
                    <div
                      key={stat.k}
                      className="rounded-xl border border-[#EFEFF5] bg-[#FAFAFC] px-2.5 py-2"
                    >
                      <p className="text-[10px] text-[#777777]">{stat.k}</p>
                      <p className="text-xs font-semibold text-[#111111]">{stat.v}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-3.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#55555E]">
                      Delivery Progress (Tasks & Milestones)
                    </span>
                    <span className="font-mono font-semibold text-[#111111]">75%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EFEAFD]">
                    <motion.div
                      initial={{ width: '20%' }}
                      animate={{ width: '75%' }}
                      transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full"
                      style={{
                        background: 'linear-gradient(90deg, #A99AF7, #C9A8FF, #DDA8F5)',
                      }}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Interactive 5-Beat Storyboard Scrubber */}
        <div className="grid grid-cols-5 border-t border-[#F1F0F6] bg-white">
          {BEATS.map((beat) => {
            const isActive = activeBeat === beat.id;
            return (
              <button
                key={beat.id}
                type="button"
                onClick={() => jumpToBeat(beat.id)}
                className={`relative px-2 py-2.5 text-center text-[10.5px] sm:text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#F8F5FE] text-[#111111] font-semibold'
                    : 'text-[#888894] hover:text-[#111111]'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute inset-x-0 top-0 h-[2px]"
                    style={{
                      background: 'linear-gradient(90deg, #A99AF7, #DDA8F5)',
                    }}
                  />
                )}
                {beat.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
