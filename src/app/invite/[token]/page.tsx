import React from 'react';
import Link from 'next/link';
import { getRepository } from '@/lib/data';
import { BriefReadyLogo } from '@/components/brand/BriefReadyLogo';
import { Card, StatusBadge } from '@/components/ui/primitives';
import { AcceptInviteButton } from '@/components/portal/AcceptInviteButton';

export const dynamic = 'force-dynamic';

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const repo = getRepository();
  const [user, preview] = await Promise.all([
    repo.getSessionUser().catch(() => null),
    repo.previewProjectInvitation(token).catch(() => null),
  ]);

  if (!preview) {
    return (
      <div className="flex min-h-screen flex-col justify-center bg-transparent px-4">
        <div className="mx-auto w-full max-w-md space-y-6 text-center">
          <div className="flex justify-center">
            <BriefReadyLogo />
          </div>
          <Card>
            <h1 className="font-display text-xl font-bold text-[#111111]">
              Invitation not found
            </h1>
            <p className="mt-2 text-sm text-[#777777]">
              This invitation link is invalid or has been removed. Ask your developer for a fresh link.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex h-10 items-center rounded-xl bg-[#111111] px-4 text-sm font-semibold text-white"
            >
              Back to BriefReady
            </Link>
          </Card>
        </div>
      </div>
    );
  }

  const emailMismatch =
    user && user.email.toLowerCase() !== preview.email.toLowerCase();

  return (
    <div className="flex min-h-screen flex-col justify-center bg-transparent px-4 py-12">
      <div className="mx-auto w-full max-w-lg space-y-6">
        <div className="text-center">
          <div className="flex justify-center">
            <BriefReadyLogo />
          </div>
          <h1 className="font-display mt-5 text-2xl font-bold text-[#111111]">
            Project Invitation
          </h1>
        </div>

        <Card className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#777777]">
                Invited Project
              </p>
              <h2 className="font-display mt-1 text-xl font-bold text-[#111111]">
                {preview.projectName}
              </h2>
              <p className="mt-1 text-sm text-[#666670]">
                Invited by <strong>{preview.inviterName}</strong> as{' '}
                <span className="font-mono text-xs">{preview.role}</span>
              </p>
            </div>
            <StatusBadge
              tone={
                preview.status === 'pending'
                  ? 'lavender'
                  : preview.status === 'accepted'
                    ? 'confirmed'
                    : 'missing'
              }
              label={preview.status.toUpperCase()}
            />
          </div>

          <div className="rounded-xl border border-[#EFEFF5] bg-[#FAFAFC] p-3.5 text-xs text-[#55555E]">
            This invitation is strictly bound to{' '}
            <strong className="text-[#111111]">{preview.email}</strong>.
          </div>

          {preview.status === 'revoked' || preview.status === 'expired' ? (
            <p className="text-sm font-medium text-[#9F1239]">
              This invitation is {preview.status} and can no longer be used.
            </p>
          ) : !user ? (
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={`/register?invite=${token}&email=${encodeURIComponent(preview.email)}`}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#111111] px-4 text-sm font-semibold text-white"
              >
                Create account to join
              </Link>
              <Link
                href={`/login?invite=${token}`}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-[#DFDFE8] bg-white px-4 text-sm font-semibold text-[#111111]"
              >
                Sign in with existing account
              </Link>
            </div>
          ) : emailMismatch ? (
            <div className="space-y-3 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-4 text-xs text-[#9F1239]">
              <p>
                You are currently signed in as <strong>{user.email}</strong>, but
                this invitation is bound to <strong>{preview.email}</strong>.
              </p>
              <Link
                href={`/login?invite=${token}`}
                className="inline-block font-semibold underline"
              >
                Sign in with {preview.email}
              </Link>
            </div>
          ) : preview.status === 'accepted' ? (
            <Link
              href={
                preview.role === 'client'
                  ? `/portal/projects/${preview.projectId}`
                  : `/dashboard/projects/${preview.projectId}`
              }
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#111111] px-4 text-sm font-semibold text-white"
            >
              Open invited project →
            </Link>
          ) : (
            <AcceptInviteButton token={token} role={preview.role} projectId={preview.projectId} />
          )}
        </Card>
      </div>
    </div>
  );
}
