'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ClipboardCopy,
  Lock,
  Mail,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  Button,
  Card,
  ErrorBanner,
  Input,
  Select,
  StatusBadge,
  Textarea,
} from '@/components/ui/primitives';
import type {
  DeveloperProjectView,
  ProjectRole,
  WorkspaceMember,
} from '@/lib/types';
import { formatDateTime } from '@/lib/utils';

export function CollaborationStudio({
  initialView,
  workspaceMembers,
}: {
  initialView: DeveloperProjectView;
  workspaceMembers: WorkspaceMember[];
}) {
  const router = useRouter();
  const [view, setView] = useState(initialView);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Message composer
  const [msgBody, setMsgBody] = useState('');
  const [linkedQuestionId, setLinkedQuestionId] = useState('');
  const [requirementRef, setRequirementRef] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  // Client invitation form
  const [inviteEmail, setInviteEmail] = useState(initialView.project.clientEmail || '');
  const [inviteRole, setInviteRole] = useState<ProjectRole>('client');
  const [expiresInDays, setExpiresInDays] = useState(7);
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState('');
  const [emailInfo, setEmailInfo] = useState('');

  // Assign existing workspace member
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRole, setAssignRole] = useState<ProjectRole>('developer');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  async function refresh(silent = false) {
    try {
      const res = await fetch(`/api/projects/${view.project.id}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && data.access === 'developer') {
        setView(data.data as DeveloperProjectView);
      }
      if (!silent) router.refresh();
    } catch {
      // ignore transient network errors during background sync
    }
  }

  // Silent live sync so client messages & answers appear instantly with no reload
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible' && busy === null) {
        void refresh(true);
      }
    }, 3000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.project.id, busy]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = msgBody.trim();
    if (!trimmed) return;
    setBusy('msg');
    setError('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          body: trimmed,
          questionId: linkedQuestionId || null,
          requirementRef: requirementRef || null,
          isInternalNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send message');

      // Show message INSTANTLY without waiting for a reload/refetch
      if (data.message) {
        setView((prev) => ({
          ...prev,
          messages: prev.messages.some((m) => m.id === data.message.id)
            ? prev.messages
            : [...prev.messages, data.message],
        }));
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 40);
      }

      setMsgBody('');
      setRequirementRef('');
      setLinkedQuestionId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Message failed');
    } finally {
      setBusy(null);
    }
  }

  async function publishQuestions() {
    setBusy('pub');
    setError('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/questions/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish');
      await refresh();
      setNotice(`Published ${data.publishedCount} question(s) to the client.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Publish failed');
    } finally {
      setBusy(null);
    }
  }

  async function reanalyzeWithAnswers() {
    setBusy('analyze');
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/analyze`, {
        method: 'POST',
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Re-analysis failed');
      if (data.version) {
        setView((prev) => ({
          ...prev,
          versions: prev.versions.some((v) => v.id === data.version.id)
            ? prev.versions
            : [...prev.versions, data.version],
        }));
      }
      await refresh(true);
      setNotice(
        `Analysis v${data.version.version} generated — ${data.version.confirmed.length} confirmed, ${data.version.unclear.length} unclear.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Re-analysis failed');
    } finally {
      setBusy(null);
    }
  }

  async function createInvitation(e: React.FormEvent) {
    e.preventDefault();
    setBusy('invite');
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/invitations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: inviteEmail,
          role: inviteRole,
          expiresInDays,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create invitation');
      setGeneratedInviteUrl(data.inviteUrl);
      setEmailInfo(data.emailStatus?.message || '');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invitation failed');
    } finally {
      setBusy(null);
    }
  }

  async function revokeInvite(invitationId: string) {
    setBusy(`rev-${invitationId}`);
    setError('');
    try {
      const res = await fetch(
        `/api/projects/${view.project.id}/invitations?invitationId=${encodeURIComponent(invitationId)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) throw new Error('Could not revoke invitation');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Revoke failed');
    } finally {
      setBusy(null);
    }
  }

  async function assignWorkspaceMember(e: React.FormEvent) {
    e.preventDefault();
    if (!assignUserId) return;
    setBusy('assign');
    setError('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: assignUserId, role: assignRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not assign member');
      setAssignUserId('');
      await refresh();
      setNotice('Project member updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assignment failed');
    } finally {
      setBusy(null);
    }
  }

  const unassignedWorkspaceMembers = workspaceMembers.filter(
    (wm) => !view.members.some((pm) => pm.userId === wm.userId)
  );
  const draftCount = view.questions.filter((q) => q.status === 'draft').length;
  const answeredCount = view.questions.filter((q) => q.status === 'answered').length;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Clarification Messenger & Q&A */}
      <div className="space-y-6 lg:col-span-7">
        {error && <ErrorBanner message={error} />}
        {notice && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4C4FA] bg-[#F6F1FE] px-4 py-3 text-xs font-medium text-[#3C2B73]">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </span>
            {notice.includes('Analysis v') && (
              <Link
                href={`/dashboard/projects/${view.project.id}/requirements`}
                className="font-bold underline"
              >
                View updated analysis →
              </Link>
            )}
          </div>
        )}

        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEFF5] pb-3.5">
            <div>
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#111111]">
                <MessageSquare className="h-4 w-4 text-[#A99AF7]" />
                Requirement Clarification Thread
              </h2>
              <p className="text-xs text-[#777777]">
                Connects developer questions, client answers, and requirement evidence.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {draftCount > 0 && (
                <Button size="sm" variant="secondary" onClick={publishQuestions} disabled={busy === 'pub'}>
                  Publish {draftCount} Draft Qs
                </Button>
              )}
              {answeredCount > 0 && (
                <Button size="sm" onClick={reanalyzeWithAnswers} disabled={busy === 'analyze'}>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{busy === 'analyze' ? 'Analysing…' : 'Re-analyse with Answers'}</span>
                </Button>
              )}
            </div>
          </div>

          {/* Published & Answered Questions */}
          <div className="space-y-2.5">
            {view.questions.map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      tone={q.status === 'answered' ? 'confirmed' : q.status === 'published' ? 'lavender' : 'neutral'}
                      label={q.status === 'draft' ? 'Draft' : q.status}
                    />
                    <span className="font-mono text-[11px] text-[#777777]">{q.category}</span>
                  </div>
                  <span className="font-mono text-[11px] uppercase text-[#777777]">{q.priority}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#111111]">{q.text}</p>
                {q.answer && (
                  <div className="mt-2 rounded-lg border border-[#D4F4E1] bg-white p-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-[#15803D]">
                        {q.answeredByName || 'Client'} · {formatDateTime(q.answeredAt)}
                      </p>
                      <span className="rounded-full bg-[#ECFDF5] border border-[#BBF7D0] px-2 py-0.5 text-[10px] font-semibold text-[#15803D]">
                        Client Portal
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-[#111111]">{q.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Conversation Messages */}
          <div className="space-y-3 border-t border-[#EFEFF5] pt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#777777]">
              Project Messages ({view.messages.length})
            </p>
            {view.messages.length === 0 ? (
              <p className="text-xs text-[#777777]">No messages posted yet.</p>
            ) : (
              view.messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-3.5 text-sm ${
                    m.isInternalNote
                      ? 'border-dashed border-[#D3C7F3] bg-[#FCFAFF]'
                      : m.senderRole === 'client'
                        ? 'border-[#D4F4E1] bg-[#F7FCF9]'
                        : 'border-[#ECECF4] bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#111111]">
                      {m.senderName}{' '}
                      <span className="font-mono text-[11px] font-normal text-[#777777]">
                        ({m.senderRole})
                      </span>
                    </span>
                    <div className="flex items-center gap-2">
                      {m.isInternalNote && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E9DDFB] px-2 py-0.5 text-[10px] font-semibold text-[#4D348B]">
                          <Lock className="h-2.5 w-2.5" /> Internal Note
                        </span>
                      )}
                      {m.requirementRef && (
                        <span className="rounded-full bg-[#F1F1F7] px-2 py-0.5 font-mono text-[10px] text-[#55555E]">
                          Ref: {m.requirementRef}
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-[#888894]">
                        {formatDateTime(m.createdAt)}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[#222228]">{m.body}</p>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={sendMessage} className="space-y-3 border-t border-[#EFEFF5] pt-4">
            <Textarea
              rows={2}
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(e as unknown as React.FormEvent);
                }
              }}
              placeholder="Write a message (Enter to send, Shift+Enter for new line)…"
            />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Select
                aria-label="Link question"
                value={linkedQuestionId}
                onChange={(e) => setLinkedQuestionId(e.target.value)}
              >
                <option value="">Link to question (optional)</option>
                {view.questions.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.text.slice(0, 60)}
                  </option>
                ))}
              </Select>
              <Input
                value={requirementRef}
                onChange={(e) => setRequirementRef(e.target.value)}
                placeholder="Requirement tag (e.g. Checkout, Deadline)"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#55555E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isInternalNote}
                  onChange={(e) => setIsInternalNote(e.target.checked)}
                  className="h-4 w-4 rounded border-[#CFCFD9]"
                />
                <span>Internal developer note (hidden from client portal)</span>
              </label>

              <Button type="submit" disabled={busy === 'msg'}>
                <Send className="h-3.5 w-3.5" />
                <span>{busy === 'msg' ? 'Sending…' : 'Send message'}</span>
              </Button>
            </div>
          </form>
        </Card>
      </div>

      {/* Right: Client Invitation & Project Members */}
      <div className="space-y-6 lg:col-span-5">
        <Card className="space-y-4">
          <h2 className="font-display flex items-center gap-2 text-base font-bold text-[#111111]">
            <Mail className="h-4 w-4 text-[#A99AF7]" />
            Client Portal Invitation
          </h2>
          <p className="text-xs text-[#666670]">
            Invitations are cryptographically bound to the recipient email and grant access strictly to this project.
          </p>

          <form onSubmit={createInvitation} className="space-y-3">
            <div>
              <label htmlFor="inv-email" className="block text-xs font-semibold text-[#33333A]">
                Recipient email *
              </label>
              <Input
                id="inv-email"
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="client@company.com"
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="inv-role" className="block text-xs font-semibold text-[#33333A]">
                  Role
                </label>
                <Select
                  id="inv-role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as ProjectRole)}
                  className="mt-1"
                >
                  <option value="client">Client</option>
                  <option value="developer">Developer</option>
                  <option value="designer">Designer</option>
                  <option value="project_manager">Project Manager</option>
                  <option value="viewer">Viewer</option>
                </Select>
              </div>
              <div>
                <label htmlFor="inv-exp" className="block text-xs font-semibold text-[#33333A]">
                  Expires (days)
                </label>
                <Input
                  id="inv-exp"
                  type="number"
                  min={1}
                  max={30}
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(Number(e.target.value))}
                  className="mt-1"
                />
              </div>
            </div>

            <Button type="submit" disabled={busy === 'invite'} className="w-full">
              <UserPlus className="h-4 w-4" />
              <span>{busy === 'invite' ? 'Creating invite…' : 'Generate invitation link'}</span>
            </Button>
          </form>

          {generatedInviteUrl && (
            <div className="rounded-xl border border-[#DFCEF9] bg-[#F8F5FE] p-3.5 space-y-2">
              <p className="text-xs font-semibold text-[#3C2B73]">Invitation Ready</p>
              {emailInfo && <p className="text-[11px] text-[#55555E]">{emailInfo}</p>}
              <div className="flex items-center gap-2">
                <Input readOnly value={generatedInviteUrl} className="font-mono text-xs" />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    navigator.clipboard.writeText(generatedInviteUrl);
                    setNotice('Invitation link copied to clipboard.');
                  }}
                >
                  <ClipboardCopy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}

          {view.invitations.length > 0 && (
            <div className="space-y-2 border-t border-[#EFEFF5] pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                Active & Past Invitations
              </p>
              {view.invitations.map((inv) => {
                const originUrl =
                  typeof window !== 'undefined'
                    ? `${window.location.origin}/invite/${inv.token}`
                    : `/invite/${inv.token}`;
                return (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#EFEFF5] bg-[#FAFAFC] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#111111]">{inv.email}</p>
                      <p className="text-[11px] text-[#777777]">
                        {inv.role} · {inv.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {inv.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(originUrl);
                              setNotice(`Copied invite link for ${inv.email}`);
                            }}
                            title="Copy invite link"
                            className="rounded-lg border border-[#E0E0EA] bg-white p-1.5 text-[#111111] hover:border-[#C9A8FF] cursor-pointer"
                          >
                            <ClipboardCopy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => revokeInvite(inv.id)}
                            title="Revoke invitation"
                            className="rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-1.5 text-[#9F1239] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Project Members & Workspace Assignment */}
        <Card className="space-y-4">
          <h2 className="font-display text-base font-bold text-[#111111]">
            Assigned Project Members ({view.members.length})
          </h2>
          <div className="space-y-2">
            {view.members.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-xl border border-[#EFEFF5] bg-[#FAFAFC] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#111111]">{m.fullName}</p>
                  <p className="text-[11px] text-[#777777]">{m.email}</p>
                </div>
                <StatusBadge tone={m.role === 'client' ? 'confirmed' : 'neutral'} label={m.role} />
              </div>
            ))}
          </div>

          {unassignedWorkspaceMembers.length > 0 && (
            <form onSubmit={assignWorkspaceMember} className="space-y-2.5 border-t border-[#EFEFF5] pt-3">
              <p className="text-xs font-semibold text-[#33333A]">
                Assign workspace teammate to this project
              </p>
              <div className="flex flex-wrap gap-2">
                <Select
                  value={assignUserId}
                  onChange={(e) => setAssignUserId(e.target.value)}
                  className="flex-1 min-w-[160px]"
                >
                  <option value="">Select member…</option>
                  {unassignedWorkspaceMembers.map((wm) => (
                    <option key={wm.userId} value={wm.userId}>
                      {wm.fullName} ({wm.role})
                    </option>
                  ))}
                </Select>
                <Select
                  value={assignRole}
                  onChange={(e) => setAssignRole(e.target.value as ProjectRole)}
                  className="w-36"
                >
                  <option value="developer">Developer</option>
                  <option value="designer">Designer</option>
                  <option value="project_manager">Project Manager</option>
                  <option value="viewer">Viewer</option>
                </Select>
                <Button type="submit" size="sm" disabled={!assignUserId || busy === 'assign'}>
                  Assign
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
