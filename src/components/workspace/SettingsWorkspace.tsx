'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, ClipboardCopy, Shield, UserPlus, Users } from 'lucide-react';
import {
  Button,
  Card,
  ErrorBanner,
  Input,
  Select,
  StatusBadge,
} from '@/components/ui/primitives';
import type { Profile, Workspace, WorkspaceMember, WorkspaceRole } from '@/lib/types';

export function SettingsWorkspace({
  initialUser,
  initialWorkspaces,
  initialWorkspaceMembers,
}: {
  initialUser: Profile;
  initialWorkspaces: Workspace[];
  initialWorkspaceMembers: Record<string, WorkspaceMember[]>;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialUser.fullName);
  const [workspaces, setWorkspaces] = useState(initialWorkspaces);
  const [selectedWsId, setSelectedWsId] = useState(initialWorkspaces[0]?.id || '');
  const [membersMap, setMembersMap] = useState(initialWorkspaceMembers);
  const [newWsName, setNewWsName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>('developer');
  const [inviteUrl, setInviteUrl] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy('profile');
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Profile update failed');
      setNotice('Profile saved.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusy(null);
    }
  }

  async function createWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!newWsName.trim()) return;
    setBusy('ws');
    setError('');
    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newWsName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create workspace');
      setWorkspaces((prev) => [...prev, data.workspace]);
      setSelectedWsId(data.workspace.id);
      setNewWsName('');
      setNotice(`Workspace "${data.workspace.name}" created.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workspace error');
    } finally {
      setBusy(null);
    }
  }

  async function inviteMember(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedWsId || !inviteEmail.trim()) return;
    setBusy('invite');
    setError('');
    setInviteUrl('');
    try {
      const res = await fetch(`/api/workspaces/${selectedWsId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not invite member');
      setInviteUrl(data.inviteUrl);
      setInviteEmail('');

      const memRes = await fetch(`/api/workspaces/${selectedWsId}/members`);
      const memData = await memRes.json();
      if (memRes.ok) {
        setMembersMap((prev) => ({ ...prev, [selectedWsId]: memData.members }));
      }
      setNotice('Workspace invitation processed.');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invite failed');
    } finally {
      setBusy(null);
    }
  }

  const currentMembers = membersMap[selectedWsId] || [];

  return (
    <div className="space-y-6">
      {error && <ErrorBanner message={error} />}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#D4C4FA] bg-[#F6F1FE] px-4 py-3 text-xs font-medium text-[#3C2B73]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile Settings */}
        <Card className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#111111]">
            Account Profile
          </h2>
          <form onSubmit={saveProfile} className="space-y-3.5">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-[#33333A]">
                Full name
              </label>
              <Input
                id="prof-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#33333A]">Email</span>
              <p className="mt-1 flex items-center justify-between rounded-xl border border-[#ECECF4] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#55555E]">
                <span>{initialUser.email}</span>
                <StatusBadge
                  tone={initialUser.emailVerified ? 'confirmed' : 'unclear'}
                  label={initialUser.emailVerified ? 'Verified' : 'Unverified'}
                />
              </p>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#33333A]">Role type</span>
              <p className="mt-1 font-mono text-xs text-[#666670]">
                {initialUser.persona}
              </p>
            </div>

            <Button type="submit" disabled={busy === 'profile'}>
              {busy === 'profile' ? 'Saving…' : 'Save profile'}
            </Button>
          </form>
        </Card>

        {/* Team Workspaces */}
        {initialUser.persona !== 'client' && (
          <Card className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#111111]">
                <Users className="h-4 w-4 text-[#A99AF7]" />
                Team Workspaces & Roles
              </h2>
              <StatusBadge tone="lavender" label="Isolated per project" />
            </div>

            <div className="rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-3 text-xs text-[#666670]">
              <p className="flex items-center gap-1.5 font-semibold text-[#111111]">
                <Shield className="h-3.5 w-3.5 text-[#A99AF7]" />
                Workspace vs Project Isolation
              </p>
              <p className="mt-1">
                Adding a teammate to a workspace allows you to assign them to specific projects, but does not automatically expose every project in the workspace.
              </p>
            </div>

            {/* Create Workspace */}
            <form onSubmit={createWorkspace} className="flex flex-wrap gap-2">
              <Input
                value={newWsName}
                onChange={(e) => setNewWsName(e.target.value)}
                placeholder="New workspace name (e.g. Agency Team)"
                className="flex-1 min-w-[200px]"
              />
              <Button type="submit" variant="secondary" disabled={busy === 'ws'}>
                Create workspace
              </Button>
            </form>

            {workspaces.length > 0 && (
              <div className="space-y-4 border-t border-[#EFEFF5] pt-4">
                <div>
                  <label htmlFor="ws-select" className="block text-xs font-semibold text-[#33333A]">
                    Manage workspace
                  </label>
                  <Select
                    id="ws-select"
                    value={selectedWsId}
                    onChange={(e) => setSelectedWsId(e.target.value)}
                    className="mt-1"
                  >
                    {workspaces.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-2">
                  {currentMembers.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-xl border border-[#ECECF4] bg-white px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#111111]">{m.fullName}</p>
                        <p className="text-[11px] text-[#777777]">{m.email}</p>
                      </div>
                      <StatusBadge tone="neutral" label={m.role} />
                    </div>
                  ))}
                </div>

                <form onSubmit={inviteMember} className="flex flex-wrap gap-2 pt-2">
                  <Input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="teammate@studio.com"
                    className="flex-1 min-w-[190px]"
                  />
                  <Select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as WorkspaceRole)}
                    className="w-40"
                  >
                    <option value="admin">Admin</option>
                    <option value="project_manager">Project Manager</option>
                    <option value="developer">Developer</option>
                    <option value="designer">Designer</option>
                    <option value="viewer">Viewer</option>
                  </Select>
                  <Button type="submit" disabled={busy === 'invite'}>
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Invite</span>
                  </Button>
                </form>

                {inviteUrl && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#DFCEF9] bg-[#F8F5FE] p-3">
                    <Input readOnly value={inviteUrl} className="font-mono text-xs" />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        navigator.clipboard.writeText(inviteUrl);
                        setNotice('Workspace invite link copied.');
                      }}
                    >
                      <ClipboardCopy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
