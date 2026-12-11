'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, ErrorBanner } from '@/components/ui/primitives';
import type { ProjectRole } from '@/lib/types';

export function AcceptInviteButton({
  token,
  role,
  projectId,
}: {
  token: string;
  role: ProjectRole;
  projectId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function accept() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/invitations/${token}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not accept invitation');
      router.push(
        role === 'client' ? `/portal/projects/${projectId}` : `/dashboard/projects/${projectId}`
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invitation acceptance failed');
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3 pt-1">
      {error && <ErrorBanner message={error} />}
      <Button onClick={accept} disabled={loading} size="lg" className="w-full">
        {loading ? 'Joining project…' : 'Accept invitation & open project'}
      </Button>
    </div>
  );
}
