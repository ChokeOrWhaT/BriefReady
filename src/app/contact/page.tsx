import React from 'react';
import Link from 'next/link';
import { Mail, ShieldCheck } from 'lucide-react';
import { Navbar } from '@/components/marketing/Navbar';
import { Footer } from '@/components/marketing/Footer';

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 space-y-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#7E6BC4]">
          Contact
        </p>
        <h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] text-[#111111]">
          Get in touch with BriefReady
        </h1>
        <div className="studio-card rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Mail className="mt-1 h-5 w-5 text-[#A99AF7]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold text-[#111111]">
                Product & Support
              </h2>
              <p className="mt-1 text-sm text-[#55555E]">
                For setup questions, Supabase/Anthropic configuration guidance, or
                team onboarding inquiries, check the setup documentation or
                contact your workspace administrator.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 border-t border-[#EFEFF5] pt-4">
            <ShieldCheck className="mt-1 h-5 w-5 text-[#15803D]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold text-[#111111]">
                Ready to start scoping?
              </h2>
              <p className="mt-1 text-sm text-[#55555E]">
                Launch a project directly in your developer workspace.
              </p>
              <Link
                href="/register"
                className="mt-3 inline-flex h-10 items-center rounded-xl bg-[#111111] px-4 text-sm font-semibold text-white"
              >
                Get started
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
