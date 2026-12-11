import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/jetbrains-mono';
import { GlobalAmbientBackground } from '@/components/background/GlobalAmbientBackground';
import './globals.css';

export const metadata: Metadata = {
  title: 'BriefReady — Turn vague requests into clear projects',
  description:
    'BriefReady converts unclear client project requests into verified requirements, structured clarification conversations, agreed scopes, and tracked project delivery.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAFAFA] text-[#111111] antialiased selection:bg-[#E9DDFB] selection:text-[#111111]">
        <GlobalAmbientBackground />
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}
