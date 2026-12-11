'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BriefReadyLogo } from '@/components/brand/BriefReadyLogo';
import { Button, Card, ErrorBanner, Input } from '@/components/ui/primitives';

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token || undefined, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reset failed');
      setDone(true);
      setTimeout(() => router.push('/login'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password');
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
            Choose a new password
          </h1>
        </div>

        <Card>
          {error && (
            <div className="mb-4">
              <ErrorBanner message={error} />
            </div>
          )}

          {done ? (
            <div className="space-y-3 text-center text-sm text-[#15803D]">
              <p className="font-semibold">Password updated successfully.</p>
              <Link href="/login" className="font-semibold text-[#111111] underline">
                Continue to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="rp-pw" className="block text-xs font-semibold text-[#33333A]">
                  New password
                </label>
                <Input
                  id="rp-pw"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="rp-confirm" className="block text-xs font-semibold text-[#33333A]">
                  Confirm new password
                </label>
                <Input
                  id="rp-confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full" size="lg">
                {loading ? 'Updating…' : 'Update password'}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-transparent" />}>
      <ResetForm />
    </Suspense>
  );
}
