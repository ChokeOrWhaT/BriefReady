import React from 'react';

/**
 * Ultra-lightweight pure CSS + SVG ambient background.
 * Keeps the luminous lavender/iridescent aesthetic with zero Three.js lag.
 */
export function GlobalAmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(150deg, #FFFFFF 0%, #FAF9FD 45%, #F4EFFF 78%, #FFFFFF 100%)',
        }}
      />
      <div
        className="absolute -right-40 -top-36 h-[640px] w-[720px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(201, 168, 255, 0.24) 0%, rgba(169, 154, 247, 0.1) 44%, rgba(255, 255, 255, 0) 72%)',
        }}
      />
      <div
        className="absolute -left-44 top-1/4 h-[560px] w-[620px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(169, 154, 247, 0.16) 0%, rgba(221, 168, 245, 0.1) 44%, rgba(255, 255, 255, 0) 72%)',
        }}
      />
      <div
        className="absolute -bottom-44 right-1/4 h-[520px] w-[660px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(221, 168, 245, 0.16) 0%, rgba(233, 221, 251, 0.1) 44%, rgba(255, 255, 255, 0) 72%)',
        }}
      />
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full opacity-50"
      >
        <defs>
          <linearGradient id="brRibbon1" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9DBBFF" stopOpacity="0.32" />
            <stop offset="48%" stopColor="#DDA8F5" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#A99AF7" stopOpacity="0.24" />
          </linearGradient>
          <linearGradient id="brRibbon2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#C9A8FF" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#94B5FF" stopOpacity="0.24" />
          </linearGradient>
        </defs>
        <path
          d="M-80,760 C240,620 460,820 790,640 C1080,480 1240,260 1520,120"
          fill="none"
          stroke="url(#brRibbon1)"
          strokeWidth="48"
          strokeLinecap="round"
        />
        <path
          d="M-60,745 C250,605 470,805 800,625 C1090,465 1250,245 1530,105"
          fill="none"
          stroke="rgba(255,255,255,0.6)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M-120,210 C220,90 540,270 910,160 C1180,80 1350,220 1540,340"
          fill="none"
          stroke="url(#brRibbon2)"
          strokeWidth="26"
          strokeLinecap="round"
        />
      </svg>
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 76% 66% at 50% 42%, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0.14) 70%, rgba(255, 255, 255, 0) 100%)',
        }}
      />
    </div>
  );
}
