'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { BriefReadyLogo } from '@/components/brand/BriefReadyLogo';
import { Button, Card, ErrorBanner, Input } from '@/components/ui/primitives';
import type { UserPersona } from '@/lib/types';

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const inviteToken = params.get('invite') || '';
  const invitedEmail = params.get('email') || '';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(invitedEmail);
  const [password, setPassword] = useState('');
  const [persona, setPersona] = useState<UserPersona>(
    inviteToken ? 'client' : 'individual_developer'
  );
  const [workspaceName, setWorkspaceName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verificationUrl, setVerificationUrl] = useState<string | null>(null);
  const [pendingEmailConfirm, setPendingEmailConfirm] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          password,
          persona,
          workspaceName: persona !== 'client' ? workspaceName : undefined,
          inviteToken: inviteToken || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');

      if (data.requiresEmailVerification && !data.verificationUrl) {
        setPendingEmailConfirm(true);
        return;
      }

      if (data.verificationUrl) {
        setVerificationUrl(data.verificationUrl);
        return;
      }

      if (inviteToken) {
        router.push(`/invite/${inviteToken}`);
      } else if (persona === 'client') {
        router.push('/portal');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register');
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
            {inviteToken ? 'Join your invited project' : 'Create your BriefReady account'}
          </h1>
          <p className="mt-1.5 text-sm text-[#777777]">
            {inviteToken
              ? 'Register with the invited email address to enter your private client portal.'
              : 'Start turning vague project requests into clear, verified scope.'}
          </p>
        </div>

        <Card>
          {pendingEmailConfirm ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#15803D]" />
              <h2 className="font-display text-lg font-bold text-[#111111]">
                Check your inbox to verify your email
              </h2>
              <p className="text-sm text-[#666670]">
                We sent a confirmation link to <strong>{email}</strong>. After verifying, sign in to enter your workspace.
              </p>
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-xl bg-[#111111] px-5 text-sm font-semibold text-white"
              >
                Go to sign in
              </Link>
            </div>
          ) : verificationUrl ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-3.5 text-xs text-[#15803D]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Account created & session active</p>
                  <p className="mt-1">
                    In Local Sandbox Mode (no SMTP server), verify your email using the direct link below or continue straight to your workspace.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Link
                  href={verificationUrl.replace(/^https?:\/\/[^/]+/, '')}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#D4C4FA] bg-[#F8F5FE] px-4 text-xs font-semibold text-[#3C2B73]"
                >
                  Verify email address now
                </Link>
                <Link
                  href={
                    inviteToken
                      ? `/invite/${inviteToken}`
                      : persona === 'client'
                        ? '/portal'
                        : '/dashboard'
                  }
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-[#111111] px-4 text-sm font-semibold text-white"
                >
                  Continue to workspace
                </Link>
              </div>
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-4">
                  <ErrorBanner message={error} />
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-semibold text-[#33333A]">
                    Full name
                  </label>
                  <Input
                    id="reg-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-xs font-semibold text-[#33333A]">
                    Email address
                  </label>
                  <Input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@studio.com"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <label htmlFor="reg-password" className="block text-xs font-semibold text-[#33333A]">
                    Password (8+ characters)
                  </label>
                  <Input
                    id="reg-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#33333A]">
                    I am using BriefReady as
                  </span>
                  <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {(
                      [
                        ['individual_developer', 'Freelancer'],
                        ['team_member', 'Small team'],
                        ['client', 'Client'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setPersona(val)}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                          persona === val
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-[#E0E0EA] bg-white text-[#55555E] hover:border-[#C9A8FF]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {persona !== 'client' && (
                  <div>
                    <label htmlFor="reg-ws" className="block text-xs font-semibold text-[#33333A]">
                      Workspace name (optional)
                    </label>
                    <Input
                      id="reg-ws"
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      placeholder="Mercer Web Studio"
                      className="mt-1.5"
                    />
                  </div>
                )}

                <div className="flex items-start gap-2 rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-3 text-[11.5px] text-[#666670]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7E6BC4]" aria-hidden="true" />
                  <span>
                    Project request text and clarification answers may be processed by an AI provider when configured. Client emails are not sent to AI models.
                  </span>
                </div>

                <Button type="submit" disabled={loading} className="w-full" size="lg">
                  <span>{loading ? 'Creating account…' : 'Create account'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </form>
            </>
          )}
        </Card>

        <p className="text-center text-sm text-[#777777]">
          Already have an account?{' '}
          <Link
            href={inviteToken ? `/login?invite=${inviteToken}` : '/login'}
            className="font-semibold text-[#111111] underline decoration-[#C9A8FF] underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-transparent" />}>
      <RegisterForm />
    </Suspense>
  );
}
