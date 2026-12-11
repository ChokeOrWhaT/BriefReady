'use client';

import React, { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import { cn } from '@/lib/utils';

const FloatingGlassRibbonsCanvas = dynamic(
  () => import('./FloatingGlassRibbonsCanvas'),
  { ssr: false }
);

/**
 * 4-Layer Reusable Global Ambient & 3D Glass Ribbon Background:
 * - Layer 1: Subtle white-to-lavender base atmosphere
 * - Layer 2: Soft radial purple, lavender & pink ambient clouds near edges (zero CSS blur pass)
 * - Layer 3: Lazy-loaded Three.js 3D translucent iridescent glass ribbons (+ SVG fallback)
 * - Layer 4: Subtle optical highlight veil preserving crisp #111111 readability
 */
export function GlobalAmbientBackground() {
  const [webglReady, setWebglReady] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const handleReady = useCallback(() => setWebglReady(true), []);
  const handleFallback = useCallback(() => setWebglUnavailable(true), []);

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Layer 1: Predominantly off-white to soft lavender-periwinkle base */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(150deg, #FFFFFF 0%, #FAF8FF 42%, #F3EDFF 76%, #FFFFFF 100%)',
        }}
      />

      {/* Layer 2: Soft purple, lavender & pink radial clouds (pure radial gradients — zero GPU blur pass) */}
      <div
        className="ambient-cloud-a absolute -right-40 -top-36 h-[680px] w-[760px] rounded-full sm:h-[820px] sm:w-[900px]"
        style={{
          background:
            'radial-gradient(circle, rgba(201, 168, 255, 0.34) 0%, rgba(169, 154, 247, 0.16) 42%, rgba(255, 255, 255, 0) 72%)',
        }}
      />
      <div
        className="ambient-cloud-b absolute -left-44 top-1/4 h-[600px] w-[660px] rounded-full sm:h-[760px] sm:w-[820px]"
        style={{
          background:
            'radial-gradient(circle, rgba(169, 154, 247, 0.25) 0%, rgba(221, 168, 245, 0.16) 44%, rgba(255, 255, 255, 0) 72%)',
        }}
      />
      <div
        className="absolute -bottom-44 right-1/4 h-[580px] w-[720px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(221, 168, 245, 0.26) 0%, rgba(233, 221, 251, 0.18) 44%, rgba(255, 255, 255, 0) 72%)',
        }}
      />

      {/* Layer 3a: Lightweight SVG iridescent fallback */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className={cn(
          'absolute inset-0 h-full w-full transition-opacity duration-500',
          webglReady && !webglUnavailable ? 'opacity-15' : 'opacity-65'
        )}
      >
        <defs>
          <linearGradient id="fallbackRibbon1" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9DBBFF" stopOpacity="0.45" />
            <stop offset="45%" stopColor="#DDA8F5" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#A99AF7" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="fallbackRibbon2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.7" />
            <stop offset="50%" stopColor="#C9A8FF" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#94B5FF" stopOpacity="0.38" />
          </linearGradient>
        </defs>
        <path
          d="M-80,760 C240,620 460,820 790,640 C1080,480 1240,260 1520,120"
          fill="none"
          stroke="url(#fallbackRibbon1)"
          strokeWidth="56"
          strokeLinecap="round"
        />
        <path
          d="M-60,745 C250,605 470,805 800,625 C1090,465 1250,245 1530,105"
          fill="none"
          stroke="rgba(255,255,255,0.72)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M-120,210 C220,90 540,270 910,160 C1180,80 1350,220 1540,340"
          fill="none"
          stroke="url(#fallbackRibbon2)"
          strokeWidth="30"
          strokeLinecap="round"
        />
      </svg>

      {/* Layer 3b: Real Three.js 3D translucent iridescent glass ribbons */}
      {!webglUnavailable && (
        <div
          className={cn(
            'absolute inset-0 transition-opacity duration-500',
            webglReady ? 'opacity-100' : 'opacity-0'
          )}
        >
          <FloatingGlassRibbonsCanvas
            onReady={handleReady}
            onFallback={handleFallback}
          />
        </div>
      )}

      {/* Layer 4: Subtle central optical readability mask */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 72% 62% at 50% 42%, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.08) 68%, rgba(255, 255, 255, 0) 100%)',
        }}
      />
    </div>
  );
}
