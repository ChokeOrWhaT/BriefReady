import React from 'react';
import { getRepository } from '@/lib/data';
import { Navbar } from '@/components/marketing/Navbar';
import { HeroSection } from '@/components/marketing/HeroSection';
import { MarketingSections } from '@/components/marketing/MarketingSections';
import { Footer } from '@/components/marketing/Footer';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getRepository().getSessionUser().catch(() => null);

  return (
    <div className="min-h-screen bg-transparent">
      <Navbar userEmail={user?.email ?? null} userPersona={user?.persona ?? null} />
      <main>
        <HeroSection isAuthenticated={Boolean(user)} />
        <MarketingSections isAuthenticated={Boolean(user)} />
      </main>
      <Footer />
    </div>
  );
}
