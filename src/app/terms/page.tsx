import React from 'react';
import { Navbar } from '@/components/marketing/Navbar';
import { Footer } from '@/components/marketing/Footer';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 space-y-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
          Terms of Use
        </p>
        <h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] text-[#111111]">
          Terms of Service
        </h1>
        <div className="studio-card rounded-2xl p-6 space-y-4 text-sm leading-relaxed text-[#55555E]">
          <p>
            BriefReady assists developers and clients in clarifying software
            project requirements, drafting project briefs, and tracking
            delivery milestones.
          </p>
          <p>
            AI-assisted analysis outputs are treated as untrusted drafts until
            quotes are verified and a human developer reviews and publishes
            questions or scope briefs for client sign-off.
          </p>
          <p>
            Approved brief versions record the timestamp, version number, and
            approving party for auditability. Any changes after dual approval
            require creating a new brief version.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
