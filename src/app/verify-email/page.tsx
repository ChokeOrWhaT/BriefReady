'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { BriefReadyLogo } from '@/components/brand/BriefReadyLogo';
import { Card, ErrorBanner } from '@/components/ui/primitives';

function VerifyContent() {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying email address…');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token.');
      return;
    }
    fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Verification failed');
        setStatus('ok');
        setMessage(d.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err instanceof Error ? err.message : 'Verification failed');
      });
  }, [token]);

  return (
    <div className="flex min-h-screen flex-col justify-center bg-transparent px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <BriefReadyLogo />
        </div>
        <Card className="text-center space-y-4">
          {status === 'loading' && <p className="text-sm text-[#666670]">{message}</p>}
          {status === 'ok' && (
            <>
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#15803D]" />
              <h1 className="font-display text-xl font-bold text-[#111111]">{message}</h1>
              <Link
                href="/dashboard"
                className="inline-flex h-10 items-center rounded-xl bg-[#111111] px-5 text-sm font-semibold text-white"
              >
                Open workspace
              </Link>
            </>
          )}
          {status === 'error' && <ErrorBanner message={message} />}
        </Card>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-transparent" />}>
      <VerifyContent />
    </Suspense>
  );
}
