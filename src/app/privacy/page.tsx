import React from 'react';
import { Navbar } from '@/components/marketing/Navbar';
import { Footer } from '@/components/marketing/Footer';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 space-y-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
          Privacy & AI Data Handling
        </p>
        <h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] text-[#111111]">
          Privacy Policy
        </h1>
        <div className="studio-card rounded-2xl p-6 space-y-4 text-sm leading-relaxed text-[#55555E]">
          <section>
            <h2 className="font-display text-base font-bold text-[#111111]">
              1. AI Provider Processing Disclosure
            </h2>
            <p className="mt-1.5">
              When server-side Anthropic Claude analysis is enabled via
              <code className="mx-1 rounded bg-[#F3F2F8] px-1.5 py-0.5 text-xs">ANTHROPIC_API_KEY</code>,
              BriefReady sends only the project request text and submitted client
              clarification answers to the AI provider to extract structured
              requirements and questions. Client contact details (such as client
              email addresses and personal phone numbers) are never sent
              unnecessarily to the AI model.
            </p>
          </section>
          <section>
            <h2 className="font-display text-base font-bold text-[#111111]">
              2. Project Isolation & Access Control
            </h2>
            <p className="mt-1.5">
              Workspace membership does not automatically grant access to every
              project. Access is enforced server-side and via Supabase Row Level
              Security policies based on explicit project membership. Clients can
              only access projects to which they have been invited and files
              explicitly shared with them.
            </p>
          </section>
          <section>
            <h2 className="font-display text-base font-bold text-[#111111]">
              3. Private Document Storage
            </h2>
            <p className="mt-1.5">
              Uploaded project files are stored in private storage buckets and
              delivered exclusively through permission-checked signed URLs or
              authenticated download endpoints.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
