'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BriefReadyLogo } from '@/components/brand/BriefReadyLogo';
import { Button, Card, ErrorBanner, Input } from '@/components/ui/primitives';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [resetUrl, setResetUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setResetUrl('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setMessage(data.message);
      if (data.resetUrl) setResetUrl(data.resetUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-transparent px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="flex justify-center">
            <BriefReadyLogo />
          </div>
          <h1 className="font-display mt-5 text-2xl font-bold text-[#111111]">
            Reset your password
          </h1>
          <p className="mt-1.5 text-sm text-[#777777]">
            Enter your account email and we will send recovery instructions.
          </p>
        </div>

        <Card>
          {error && (
            <div className="mb-4">
              <ErrorBanner message={error} />
            </div>
          )}

          {message && (
            <div className="mb-4 rounded-xl border border-[#DFCEF9] bg-[#F6F1FE] p-3.5 text-xs text-[#3C2B73]">
              <p>{message}</p>
              {resetUrl && (
                <Link
                  href={resetUrl.replace(/^https?:\/\/[^/]+/, '')}
                  className="mt-2 inline-block font-semibold underline"
                >
                  Open password reset page →
                </Link>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="fp-email" className="block text-xs font-semibold text-[#33333A]">
                Email address
              </label>
              <Input
                id="fp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                className="mt-1.5"
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>
        </Card>

        <p className="text-center text-sm text-[#777777]">
          <Link href="/login" className="font-semibold text-[#111111] hover:underline">
            ← Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
