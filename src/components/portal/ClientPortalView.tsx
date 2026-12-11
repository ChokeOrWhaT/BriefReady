'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  Flag,
  HelpCircle,
  MessageSquare,
  Send,
} from 'lucide-react';
import {
  Button,
  Card,
  ErrorBanner,
  Input,
  StatusBadge,
  Textarea,
} from '@/components/ui/primitives';
import type { ClientProjectView, ProjectBriefContent } from '@/lib/types';
import { formatBytes, formatDate, formatDateTime } from '@/lib/utils';

const BRIEF_LABELS: Array<{ key: keyof ProjectBriefContent; label: string }> = [
  { key: 'overview', label: 'Project overview' },
  { key: 'deliverables', label: 'Confirmed deliverables' },
  { key: 'features', label: 'Features' },
  { key: 'designRequirements', label: 'Design requirements' },
  { key: 'constraints', label: 'Constraints' },
  { key: 'timeline', label: 'Timeline' },
  { key: 'contentResponsibility', label: 'Content responsibilities' },
  { key: 'definitionOfDone', label: 'Definition of done' },
  { key: 'openDecisions', label: 'Open decisions' },
];

export function ClientPortalView({ initialView }: { initialView: ClientProjectView }) {
  const router = useRouter();
  const [view, setView] = useState(initialView);
  const [answersDraft, setAnswersDraft] = useState<Record<string, string>>({});
  const [messageBody, setMessageBody] = useState('');
  const [approvalComment, setApprovalComment] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function refresh() {
    const res = await fetch(`/api/projects/${view.project.id}`);
    const data = await res.json();
    if (res.ok && data.access === 'client') {
      setView(data.data as ClientProjectView);
    }
    router.refresh();
  }

  async function submitAnswer(questionId: string) {
    const answer = (answersDraft[questionId] || '').trim();
    if (!answer) return;
    setBusy(`q-${questionId}`);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, answer }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit answer');
      setAnswersDraft((prev) => ({ ...prev, [questionId]: '' }));
      await refresh();
      setNotice('Answer saved and shared with your developer.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Answer failed');
    } finally {
      setBusy(null);
    }
  }

  async function sendClientMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!messageBody.trim()) return;
    setBusy('msg');
    setError('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: messageBody }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Message failed');
      setMessageBody('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Message failed');
    } finally {
      setBusy(null);
    }
  }

  async function approveBrief(decision: 'approved' | 'changes_requested') {
    setBusy(`app-${decision}`);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/brief/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, comment: approvalComment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit approval');
      setApprovalComment('');
      await refresh();
      setNotice(
        decision === 'approved'
          ? `Scope approval recorded for Brief v${data.brief.version}.`
          : `Change request recorded for Brief v${data.brief.version}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval action failed');
    } finally {
      setBusy(null);
    }
  }

  const currentVersion = view.brief?.version ?? 1;
  const versionApprovals = view.approvals.filter(
    (a) => a.briefVersion === currentVersion
  );
  const clientApproved = versionApprovals.some(
    (a) => a.party === 'client' && a.decision === 'approved'
  );
  const devApproved = versionApprovals.some(
    (a) => a.party === 'developer' && a.decision === 'approved'
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/portal"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777777] hover:text-[#111111]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Client Portal</span>
        </Link>

        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">
                {view.project.name}
              </h1>
              <StatusBadge tone="lavender" label={view.lifecycleStatus} />
              {view.project.demo && <StatusBadge tone="neutral" label="Sample Data" />}
            </div>
            <p className="mt-1 text-sm text-[#666670]">
              {view.workspaceName} · {view.openQuestions} open question(s) ·{' '}
              {view.progress}% tasks completed
            </p>
          </div>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-3 text-xs font-medium text-[#15803D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Questions, Conversation, Project Brief & Sign-off */}
        <div className="space-y-6 lg:col-span-8">
          {/* Clarification Questions */}
          <Card className="space-y-4">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#111111]">
              <HelpCircle className="h-4 w-4 text-[#A99AF7]" />
              Questions Awaiting Your Input ({view.questions.length})
            </h2>

            {view.questions.length === 0 ? (
              <p className="text-sm text-[#777777]">
                No questions have been published for this project yet.
              </p>
            ) : (
              <div className="space-y-3">
                {view.questions.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge
                        tone={
                          q.status === 'answered'
                            ? 'confirmed'
                            : q.priority === 'high'
                              ? 'missing'
                              : 'lavender'
                        }
                        label={q.status === 'answered' ? 'Answered ✓' : `${q.priority} priority`}
                      />
                      <span className="font-mono text-[11px] text-[#777777]">
                        {q.category}
                      </span>
                    </div>

                    <p className="mt-2 text-sm font-semibold text-[#111111]">{q.text}</p>

                    {q.answer ? (
                      <div className="mt-2.5 rounded-lg border border-[#D4F4E1] bg-white p-3">
                        <p className="text-[11px] font-semibold text-[#15803D]">
                          Your answer · {formatDateTime(q.answeredAt)}
                        </p>
                        <p className="mt-1 text-sm text-[#111111]">{q.answer}</p>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          submitAnswer(q.id);
                        }}
                        className="mt-3 flex flex-wrap gap-2"
                      >
                        <Input
                          required
                          maxLength={2000}
                          value={answersDraft[q.id] || ''}
                          onChange={(e) =>
                            setAnswersDraft((prev) => ({
                              ...prev,
                              [q.id]: e.target.value,
                            }))
                          }
                          placeholder="Write your clear answer here…"
                          className="flex-1 min-w-[220px]"
                        />
                        <Button type="submit" disabled={busy === `q-${q.id}`}>
                          {busy === `q-${q.id}` ? 'Saving…' : 'Submit answer'}
                        </Button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Project Brief & Scope Approval */}
          {view.brief && (
            <Card className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEFF5] pb-4">
                <div>
                  <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#111111]">
                    <ClipboardCheck className="h-4 w-4 text-[#A99AF7]" />
                    Project Scope Brief · v{view.brief.version}
                  </h2>
                  <p className="text-xs text-[#666670]">
                    Please review the confirmed scope below. Once both parties approve, this version is locked.
                  </p>
                </div>
                <StatusBadge
                  tone={view.brief.status === 'approved' ? 'confirmed' : 'lavender'}
                  label={view.brief.status.replace('_', ' ')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {BRIEF_LABELS.map(({ key, label }) => (
                  <div
                    key={key}
                    className={`rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-3.5 ${
                      key === 'overview' || key === 'deliverables' ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                      {label}
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm text-[#111111]">
                      {view.brief!.content[key]}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[#E5E2F2] bg-[#FAF9FE] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111]">
                    Approval Status for v{view.brief.version}
                  </span>
                  <div className="flex gap-2">
                    <StatusBadge
                      tone={devApproved ? 'confirmed' : 'neutral'}
                      label={devApproved ? 'Developer Approved ✓' : 'Developer Pending'}
                    />
                    <StatusBadge
                      tone={clientApproved ? 'confirmed' : 'neutral'}
                      label={clientApproved ? 'Client Approved ✓' : 'Your Sign-off Pending'}
                    />
                  </div>
                </div>

                {view.brief.status !== 'approved' && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <Input
                      value={approvalComment}
                      onChange={(e) => setApprovalComment(e.target.value)}
                      placeholder="Optional note or requested edit…"
                      className="flex-1 min-w-[200px]"
                    />
                    <Button
                      type="button"
                      disabled={busy === 'app-approved' || clientApproved}
                      onClick={() => approveBrief('approved')}
                    >
                      {clientApproved ? 'Approved ✓' : 'Approve Project Brief'}
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      disabled={busy === 'app-changes_requested'}
                      onClick={() => approveBrief('changes_requested')}
                    >
                      Request Changes
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Clarification Conversation */}
          <Card className="space-y-4">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#111111]">
              <MessageSquare className="h-4 w-4 text-[#A99AF7]" />
              Project Conversation
            </h2>

            <div className="space-y-2.5">
              {view.messages.length === 0 ? (
                <p className="text-xs text-[#777777]">No messages yet.</p>
              ) : (
                view.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl border p-3.5 text-sm ${
                      m.senderRole === 'client'
                        ? 'border-[#D4F4E1] bg-[#F7FCF9]'
                        : 'border-[#ECECF4] bg-[#FAFAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#111111]">
                        {m.senderName} ({m.senderRole})
                      </span>
                      <span className="font-mono text-[11px] text-[#888894]">
                        {formatDateTime(m.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-[#222228]">{m.body}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={sendClientMessage} className="space-y-2.5 border-t border-[#EFEFF5] pt-3">
              <Textarea
                rows={2}
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                placeholder="Send a reply or clarification note to your developer…"
              />
              <Button type="submit" disabled={busy === 'msg'}>
                <Send className="h-3.5 w-3.5" />
                <span>{busy === 'msg' ? 'Sending…' : 'Send message'}</span>
              </Button>
            </form>
          </Card>
        </div>

        {/* Right: Progress, Milestones, Verified Requirements & Shared Files */}
        <div className="space-y-6 lg:col-span-4">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#111111]">
                Delivery Progress
              </h2>
              <span className="font-mono text-lg font-bold text-[#111111]">
                {view.progress}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFEAFD]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${view.progress}%`,
                  background: 'linear-gradient(90deg, #A99AF7, #DDA8F5)',
                }}
              />
            </div>
            <p className="text-xs text-[#666670]">
              {view.completedTasks} of {view.totalTasks} tasks completed
            </p>

            <div className="space-y-2 pt-2">
              {view.tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#ECECF4] bg-[#FAFAFC] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#111111]">
                      {t.milestone ? <Flag className="mr-1 inline h-3 w-3 text-[#7E6BC4]" /> : null}
                      {t.title}
                    </p>
                    {t.dueDate && (
                      <p className="text-[10.5px] text-[#777777]">
                        Due {formatDate(t.dueDate)}
                      </p>
                    )}
                  </div>
                  <StatusBadge
                    tone={t.status === 'Completed' ? 'confirmed' : 'neutral'}
                    label={t.status}
                  />
                </div>
              ))}
            </div>
          </Card>

          {/* Confirmed Requirements */}
          {view.latestAnalysis && (
            <Card className="space-y-3">
              <h2 className="font-display text-base font-bold text-[#111111]">
                Confirmed Requirements ({view.latestAnalysis.confirmed.length})
              </h2>
              {view.latestAnalysis.confirmed.length === 0 ? (
                <p className="text-xs text-[#777777]">
                  Confirmed requirements will appear after answers are verified.
                </p>
              ) : (
                <div className="space-y-2">
                  {view.latestAnalysis.confirmed.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-[#D4F4E1] bg-[#F7FCF9] p-3 text-xs"
                    >
                      <p className="font-semibold text-[#111111]">{c.requirement}</p>
                      <p className="mt-1 font-mono text-[11px] text-[#15803D]">
                        Evidence: “{c.quote}”
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Shared Files ONLY */}
          <Card className="space-y-3">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[#111111]">
              <FileText className="h-4 w-4 text-[#A99AF7]" />
              Shared Files ({view.files.length})
            </h2>
            {view.files.length === 0 ? (
              <p className="text-xs text-[#777777]">
                No files have been shared with the client portal yet.
              </p>
            ) : (
              <div className="space-y-2">
                {view.files.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#ECECF4] bg-[#FAFAFC] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#111111]">{f.fileName}</p>
                      <p className="text-[10.5px] text-[#777777]">
                        {formatBytes(f.sizeBytes)}
                      </p>
                    </div>
                    <a
                      href={`/api/projects/${view.project.id}/files/${f.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DFDFE8] bg-white px-2.5 py-1 text-xs font-semibold text-[#111111]"
                    >
                      <Download className="h-3 w-3" />
                      <span>Download</span>
                    </a>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
