'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, CheckCircle2, Lock } from 'lucide-react';
import { BriefReadyLogo } from '@/components/brand/BriefReadyLogo';
import { Button, Card, ErrorBanner, Input } from '@/components/ui/primitives';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const inviteToken = params.get('invite') || '';
  const verified = params.get('verified') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sandboxMode, setSandboxMode] = useState(false);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setSandboxMode(d.backendMode === 'local_sandbox'))
      .catch(() => undefined);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');

      if (inviteToken) {
        router.push(`/invite/${inviteToken}`);
      } else if (data.user?.persona === 'client') {
        router.push('/portal');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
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
          <h1 className="font-display mt-5 text-2xl font-bold tracking-tight text-[#111111]">
            Sign in to your workspace
          </h1>
          <p className="mt-1.5 text-sm text-[#777777]">
            Manage clarified requirements, project briefs, and delivery progress.
          </p>
        </div>

        <Card>
          {verified && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-medium text-[#15803D]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Email verified. You can now sign in.</span>
            </div>
          )}

          {error && (
            <div className="mb-4">
              <ErrorBanner message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#33333A]">
                Email address
              </label>
              <Input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                className="mt-1.5"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#33333A]">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#6F59B8] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5"
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full" size="lg">
              <span>{loading ? 'Signing in…' : 'Sign in'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          {sandboxMode && (
            <div className="mt-5 rounded-xl border border-[#E5DDF9] bg-[#F8F5FE] p-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5A449C]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Local Sandbox Demo Credentials (Sample Data)
              </p>
              <p className="mt-1 text-xs text-[#55555E]">
                Supabase credentials are not configured in <code className="font-mono">.env.local</code>.
                Pre-fill a clearly labelled demo account or create your own account below:
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('dev@briefready.demo');
                    setPassword('DemoPass123!');
                  }}
                  className="rounded-lg border border-[#D4C4FA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2E2258] hover:bg-[#F2ECFE] cursor-pointer"
                >
                  Fill Sample Developer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('client@briefready.demo');
                    setPassword('DemoPass123!');
                  }}
                  className="rounded-lg border border-[#D4C4FA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2E2258] hover:bg-[#F2ECFE] cursor-pointer"
                >
                  Fill Sample Client
                </button>
              </div>
            </div>
          )}
        </Card>

        <p className="text-center text-sm text-[#777777]">
          New to BriefReady?{' '}
          <Link
            href={inviteToken ? `/register?invite=${inviteToken}` : '/register'}
            className="font-semibold text-[#111111] underline decoration-[#C9A8FF] underline-offset-4"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-transparent" />}>
      <LoginForm />
    </Suspense>
  );
}
