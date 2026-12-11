'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  FileCheck2,
  FileQuestion,
  Lock,
  Printer,
  Send,
  ShieldAlert,
  Sparkles,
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
import type { DeveloperProjectView, ProjectBriefContent } from '@/lib/types';
import { formatDateTime } from '@/lib/utils';

const BRIEF_FIELDS: Array<{ key: keyof ProjectBriefContent; label: string }> = [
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

export function RequirementsStudio({ initialView }: { initialView: DeveloperProjectView }) {
  const router = useRouter();
  const [view, setView] = useState<DeveloperProjectView>(initialView);
  const [selectedVersionNum, setSelectedVersionNum] = useState<number>(
    initialView.versions[initialView.versions.length - 1]?.version ?? 0
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Brief editor state
  const [briefDraft, setBriefDraft] = useState<ProjectBriefContent>(
    initialView.brief?.content ?? {
      overview: initialView.project.description || 'To be confirmed',
      deliverables: 'To be confirmed',
      features: 'To be confirmed',
      designRequirements: 'To be confirmed',
      constraints: 'To be confirmed',
      timeline: 'To be confirmed',
      contentResponsibility: 'To be confirmed',
      definitionOfDone: 'To be confirmed',
      openDecisions: 'To be confirmed',
    }
  );
  const [approvalComment, setApprovalComment] = useState('');

  // Custom question form
  const [customQ, setCustomQ] = useState('');
  const [customPriority, setCustomPriority] = useState<'high' | 'medium' | 'low'>('high');

  // Inline quote highlight state
  const [highlightedQuote, setHighlightedQuote] = useState<{
    text: string;
    tone: 'confirmed' | 'unclear';
  } | null>(null);

  function renderHighlightedRequest(sourceText: string) {
    if (!highlightedQuote || !highlightedQuote.text.trim()) {
      return sourceText;
    }
    const q = highlightedQuote.text.trim();
    const idx = sourceText.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return sourceText;
    const before = sourceText.slice(0, idx);
    const match = sourceText.slice(idx, idx + q.length);
    const after = sourceText.slice(idx + q.length);
    const markClass =
      highlightedQuote.tone === 'confirmed'
        ? 'rounded-md bg-[#BBF7D0] px-1 py-0.5 text-[#14532D] font-semibold'
        : 'rounded-md bg-[#FDE68A] px-1 py-0.5 text-[#78350F] font-semibold';
    return (
      <>
        {before}
        <mark className={markClass}>{match}</mark>
        {after}
      </>
    );
  }

  const activeVersion =
    view.versions.find((v) => v.version === selectedVersionNum) ||
    view.versions[view.versions.length - 1] ||
    null;

  async function refreshProject() {
    const res = await fetch(`/api/projects/${view.project.id}`, {
      cache: 'no-store',
    });
    const data = await res.json();
    if (res.ok && data.access === 'developer') {
      const next = data.data as DeveloperProjectView;
      setView(next);
      if (next.versions.length > 0) {
        setSelectedVersionNum(next.versions[next.versions.length - 1].version);
      }
      if (next.brief) {
        setBriefDraft(next.brief.content);
      }
    }
    router.refresh();
  }

  async function runAnalyze() {
    setBusy('analyze');
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/analyze`, {
        method: 'POST',
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');

      // Immediately update UI with the returned version (zero lag)
      if (data.version) {
        setView((prev) => ({
          ...prev,
          versions: prev.versions.some((v) => v.id === data.version.id)
            ? prev.versions
            : [...prev.versions, data.version],
        }));
        setSelectedVersionNum(data.version.version);
      }

      await refreshProject();
      const diffCount = data.version?.changes?.length ?? 0;
      setNotice(
        `Analysis updated to v${data.version.version} — ${data.version.confirmed.length} confirmed, ${data.version.unclear.length} unclear (${diffCount} change note${diffCount === 1 ? '' : 's'}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setBusy(null);
    }
  }

  async function markReviewed(versionId: string) {
    setBusy('review');
    setError('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/analyze`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ versionId }),
      });
      if (!res.ok) throw new Error('Could not mark version reviewed');
      await refreshProject();
      setNotice('Version marked as human-reviewed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review update failed');
    } finally {
      setBusy(null);
    }
  }

  async function publishAllDrafts() {
    setBusy('publish');
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/questions/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not publish questions');
      await refreshProject();
      setNotice(`${data.publishedCount} question(s) published to the client portal.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Publish failed');
    } finally {
      setBusy(null);
    }
  }

  async function addCustomQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!customQ.trim()) return;
    setBusy('addq');
    setError('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: customQ,
          priority: customPriority,
          category: 'Custom Clarification',
          publishImmediately: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add question');
      setCustomQ('');
      await refreshProject();
      setNotice('Question added and published to client portal.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add question');
    } finally {
      setBusy(null);
    }
  }

  async function saveBrief(publishForApproval: boolean) {
    setBusy(publishForApproval ? 'brief-pub' : 'brief-save');
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/brief`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: briefDraft, publishForApproval }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save brief');
      await refreshProject();
      setNotice(
        publishForApproval
          ? `Brief v${data.brief.version} published for scope approval.`
          : `Brief v${data.brief.version} saved.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(null);
    }
  }

  async function submitDeveloperApproval(decision: 'approved' | 'changes_requested') {
    setBusy(`approve-${decision}`);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/brief/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, comment: approvalComment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Approval action failed');
      setApprovalComment('');
      await refreshProject();
      setNotice(
        decision === 'approved'
          ? `Developer approval recorded for Brief v${data.brief.version}.`
          : `Change request recorded for Brief v${data.brief.version}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval action failed');
    } finally {
      setBusy(null);
    }
  }

  function exportBriefText(format: 'plain' | 'markdown') {
    const lines = BRIEF_FIELDS.map(({ key, label }) => {
      const val = briefDraft[key] || 'To be confirmed';
      return format === 'markdown' ? `## ${label}\n${val}\n` : `${label.toUpperCase()}\n${val}\n`;
    });
    const header =
      format === 'markdown'
        ? `# ${view.project.name} — Project Brief (v${view.brief?.version || 1})\n\n`
        : `${view.project.name} — Project Brief (v${view.brief?.version || 1})\n\n`;
    navigator.clipboard.writeText(header + lines.join('\n')).then(() => {
      setNotice(`Copied brief as ${format === 'markdown' ? 'Markdown' : 'plain text'}.`);
    });
  }

  const draftQuestions = view.questions.filter((q) => q.status === 'draft');
  const currentBriefVersion = view.brief?.version ?? 1;
  const currentVersionApprovals = view.approvals.filter(
    (a) => a.briefVersion === currentBriefVersion
  );
  const devApproved = currentVersionApprovals.some(
    (a) => a.party === 'developer' && a.decision === 'approved'
  );
  const clientApproved = currentVersionApprovals.some(
    (a) => a.party === 'client' && a.decision === 'approved'
  );

  return (
    <div className="space-y-8">
      {error && <ErrorBanner message={error} />}
      {notice && (
        <div className="no-print flex items-center gap-2 rounded-xl border border-[#D4C4FA] bg-[#F6F1FE] px-4 py-3 text-xs font-medium text-[#3C2B73]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Original Request + Analyse Trigger */}
      <Card className="no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#111111]">
                Original Client Request
              </h2>
              <StatusBadge tone="locked" label="Read-Only Source" />
            </div>
            <p className="mt-1 text-xs text-[#777777]">
              Every Confirmed requirement must match an exact quote in this request or a verified client answer.
            </p>
          </div>
          <Button onClick={runAnalyze} disabled={busy === 'analyze'}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>
              {busy === 'analyze'
                ? 'Analysing…'
                : view.versions.length > 0
                  ? 'Re-analyse with Answers'
                  : 'Analyse Request'}
            </span>
          </Button>
        </div>
        <div className="mt-4 whitespace-pre-wrap rounded-2xl border border-[#ECECF4] bg-[#FAFAFC] p-4 text-sm leading-relaxed text-[#111111]">
          {renderHighlightedRequest(view.originalRequest?.text || '')}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#666670]">
          <span>
            Privacy note: Only request text and client answers are processed for analysis — contact emails are never sent to AI providers.
          </span>
          {highlightedQuote && (
            <button
              type="button"
              onClick={() => setHighlightedQuote(null)}
              className="rounded-full bg-[#EFEAFD] px-2.5 py-0.5 font-semibold text-[#4B3984] hover:bg-[#E4D9FB] cursor-pointer"
            >
              Clear highlight ×
            </button>
          )}
        </div>
      </Card>

      {/* Analysis Versions & Trust Breakdown */}
      {activeVersion && (
        <Card className="no-print space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFEFF5] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-xl font-bold text-[#111111]">
                  Requirement Analysis v{activeVersion.version}
                </h2>
                <StatusBadge tone="lavender" label={activeVersion.mode} />
                {activeVersion.reviewedAt && (
                  <StatusBadge tone="confirmed" label="Human Reviewed ✓" />
                )}
              </div>
              <p className="mt-1 text-xs text-[#777777]">
                Created {formatDateTime(activeVersion.createdAt)} · Used{' '}
                {activeVersion.answersUsedCount} client answer(s)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {view.versions.length > 1 && (
                <Select
                  aria-label="Select analysis version"
                  value={String(activeVersion.version)}
                  onChange={(e) => setSelectedVersionNum(Number(e.target.value))}
                  className="w-auto text-xs"
                >
                  {view.versions.map((v) => (
                    <option key={v.id} value={v.version}>
                      Version {v.version} ({formatDateTime(v.createdAt)})
                    </option>
                  ))}
                </Select>
              )}

              {!activeVersion.reviewedAt && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy === 'review'}
                  onClick={() => markReviewed(activeVersion.id)}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Mark version reviewed</span>
                </Button>
              )}
            </div>
          </div>

          {/* Changes Diff vs Previous Version */}
          {activeVersion.changes.length > 0 && (
            <div className="rounded-xl border border-[#E5DDF9] bg-[#FAF8FE] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#5A449C]">
                What Changed in v{activeVersion.version}
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#2E2258]">
                {activeVersion.changes.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Custom Requirement Modules Breakdown (F8) */}
          {activeVersion.modules && activeVersion.modules.length > 0 && (
            <div className="space-y-3 border-t border-[#EFEFF5] pt-5">
              <div>
                <h3 className="font-display text-base font-bold text-[#111111]">
                  Requirement Modules Breakdown ({activeVersion.modules.length})
                </h3>
                <p className="text-xs text-[#666670]">
                  Organises features into Standard vs Custom modules with unresolved decisions kept visible instead of assumed.
                </p>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {activeVersion.modules.map((mod) => (
                  <div
                    key={mod.id}
                    className="rounded-2xl border border-[#EAEAEF] bg-[#FCFCFE] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#111111]">{mod.name}</h4>
                      <StatusBadge
                        tone={mod.type === 'custom' ? 'lavender' : 'neutral'}
                        label={mod.type === 'custom' ? 'Custom Module' : 'Standard'}
                      />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D]">
                        Detected sub-features
                      </p>
                      <p className="mt-0.5 text-xs text-[#222228]">
                        {mod.subFeatures.join(' · ')}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9A5B04]">
                        Unresolved decisions (asked, not assumed)
                      </p>
                      <ul className="mt-0.5 list-disc pl-4 text-xs text-[#55555E]">
                        {mod.unresolvedDecisions.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Three Columns: Confirmed / Unclear / Missing */}
          <div className="grid gap-5 lg:grid-cols-3">
            {/* Confirmed */}
            <section className="rounded-2xl border border-[#D4F4E1] bg-[#FAFFFC] p-4">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#15803D]">
                <CheckCircle2 className="h-4 w-4" />
                Confirmed ({activeVersion.confirmed.length})
              </h3>
              <div className="mt-3 space-y-3">
                {activeVersion.confirmed.length === 0 ? (
                  <p className="text-xs text-[#777777]">
                    No concrete quote-verified requirements yet.
                  </p>
                ) : (
                  activeVersion.confirmed.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-[#DCEFE2] bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-semibold uppercase text-[#15803D]">
                          {c.category} · Verified ✓
                        </span>
                        <span className="font-mono text-[10px] text-[#777777]">
                          {c.sourceType === 'client_response'
                            ? 'Client Answer'
                            : 'Original Request'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-[#111111]">
                        {c.requirement}
                      </p>
                      <blockquote
                        onClick={() =>
                          setHighlightedQuote({ text: c.quote, tone: 'confirmed' })
                        }
                        title="Click to highlight this quote in the Original Request"
                        className="mt-1.5 cursor-pointer border-l-2 border-[#A7F3D0] pl-2 font-mono text-[11px] text-[#44444C] transition hover:bg-[#ECFDF5] rounded-r"
                      >
                        “{c.quote}”
                      </blockquote>
                      <p className="mt-1 text-[11px] text-[#777777]">{c.explanation}</p>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Unclear */}
            <section className="rounded-2xl border border-[#FDE68A] bg-[#FFFEFA] p-4">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#9A5B04]">
                <AlertTriangle className="h-4 w-4" />
                Unclear ({activeVersion.unclear.length})
              </h3>
              <div className="mt-3 space-y-3">
                {activeVersion.unclear.length === 0 ? (
                  <p className="text-xs text-[#777777]">No vague phrases flagged.</p>
                ) : (
                  activeVersion.unclear.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-xl border border-[#F9E5A5] bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#9A5B04]">
                          “{u.phrase}”
                        </span>
                        <span className="font-mono text-[10px] text-[#777777]">
                          {u.detectedBy}
                        </span>
                      </div>
                      <blockquote
                        onClick={() =>
                          setHighlightedQuote({ text: u.quote, tone: 'unclear' })
                        }
                        title="Click to highlight this phrase in the Original Request"
                        className="mt-1 cursor-pointer font-mono text-[11px] text-[#55555E] transition hover:bg-[#FFFBEB] rounded px-1"
                      >
                        “{u.quote}”
                      </blockquote>
                      <p className="mt-1 text-[11px] text-[#666670]">{u.reason}</p>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Missing */}
            <section className="rounded-2xl border border-[#FECDD3] bg-[#FFFBFD] p-4">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#9F1239]">
                <FileQuestion className="h-4 w-4" />
                Missing Decisions ({activeVersion.missing.length})
              </h3>
              <div className="mt-3 space-y-3">
                {activeVersion.missing.length === 0 ? (
                  <p className="text-xs text-[#777777]">All core decisions addressed.</p>
                ) : (
                  activeVersion.missing.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-[#FAD4DC] bg-white p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#111111]">{m.label}</span>
                        <span className="font-mono text-[10px] uppercase text-[#9F1239]">
                          {m.priority}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#666670]">{m.question}</p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Unverified Claims blocked from Confirmed */}
          {activeVersion.unverified.length > 0 && (
            <div className="rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#475569]">
                <ShieldAlert className="h-4 w-4" />
                Unverified AI Claims (Blocked from Confirmed)
              </h3>
              <div className="mt-3 space-y-2">
                {activeVersion.unverified.map((uv) => (
                  <div key={uv.id} className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs">
                    <p className="font-semibold text-[#111111]">{uv.requirement}</p>
                    <p className="mt-1 font-mono text-[11px] text-[#64748B]">
                      Attempted quote: “{uv.quote}”
                    </p>
                    <p className="mt-1 text-[11px] text-[#9F1239]">{uv.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Developer-only recommendations */}
          <div className="rounded-2xl border border-dashed border-[#D3C7F3] bg-[#FCFAFF] p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5A449C]">
                <Lock className="h-3.5 w-3.5" />
                Developer-Only Recommendations (Hidden from Client Portal)
              </h3>
            </div>
            <ul className="mt-2.5 list-disc space-y-1 pl-5 text-xs text-[#4B4B55]">
              {activeVersion.developerRecommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          </div>
        </Card>
      )}

      {/* Prioritised Questions for Client */}
      <Card className="no-print space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111111]">
              Clarification Questions ({view.questions.length})
            </h2>
            <p className="text-xs text-[#777777]">
              Draft questions remain hidden from the client until you review and publish them.
            </p>
          </div>
          {draftQuestions.length > 0 && (
            <Button onClick={publishAllDrafts} disabled={busy === 'publish'}>
              <Send className="h-3.5 w-3.5" />
              <span>
                {busy === 'publish'
                  ? 'Publishing…'
                  : `Publish ${draftQuestions.length} Draft Question(s)`}
              </span>
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {view.questions.length === 0 ? (
            <p className="text-xs text-[#777777]">
              Run requirement analysis or add a custom question below.
            </p>
          ) : (
            view.questions.map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      tone={
                        q.priority === 'high'
                          ? 'missing'
                          : q.priority === 'medium'
                            ? 'unclear'
                            : 'neutral'
                      }
                      label={`${q.priority} priority`}
                    />
                    <StatusBadge
                      tone={
                        q.status === 'answered'
                          ? 'confirmed'
                          : q.status === 'published'
                            ? 'lavender'
                            : 'neutral'
                      }
                      label={q.status === 'draft' ? 'Draft (Hidden)' : q.status}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-[#777777]">{q.category}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-[#111111]">{q.text}</p>
                {q.answer && (
                  <div className="mt-2.5 rounded-lg border border-[#D4F4E1] bg-white p-3">
                    <p className="text-[11px] font-semibold text-[#15803D]">
                      Answered by {q.answeredByName || 'Client'} · {formatDateTime(q.answeredAt)}
                    </p>
                    <p className="mt-1 text-sm text-[#111111]">{q.answer}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <form onSubmit={addCustomQuestion} className="flex flex-wrap gap-2.5 border-t border-[#EFEFF5] pt-4">
          <Input
            value={customQ}
            onChange={(e) => setCustomQ(e.target.value)}
            placeholder="Add a custom clarification question for the client…"
            className="flex-1 min-w-[240px]"
          />
          <Select
            aria-label="Question priority"
            value={customPriority}
            onChange={(e) => setCustomPriority(e.target.value as 'high' | 'medium' | 'low')}
            className="w-36"
          >
            <option value="high">High priority</option>
            <option value="medium">Medium priority</option>
            <option value="low">Low priority</option>
          </Select>
          <Button type="submit" variant="secondary" disabled={busy === 'addq'}>
            Add & Publish
          </Button>
        </form>
      </Card>

      {/* Living Project Brief Editor & Scope Approval */}
      <Card className="print-brief-surface space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFEFF5] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-xl font-bold text-[#111111]">
                Living Project Brief
              </h2>
              <StatusBadge
                tone={view.brief?.status === 'approved' ? 'confirmed' : 'lavender'}
                label={`v${currentBriefVersion} · ${(view.brief?.status || 'draft').replace('_', ' ')}`}
              />
              {view.brief?.status === 'approved' && (
                <StatusBadge tone="locked" label="Immutable Scope Locked" />
              )}
            </div>
            <p className="mt-1 text-xs text-[#777777]">
              Unresolved items default to “To be confirmed”. Editing an approved brief creates a new version requiring fresh sign-off.
            </p>
          </div>

          <div className="no-print flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => exportBriefText('plain')}
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              <span>Copy text</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => exportBriefText('markdown')}
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              <span>Copy Markdown</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / PDF</span>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {BRIEF_FIELDS.map(({ key, label }) => (
            <div
              key={key}
              className={key === 'overview' || key === 'deliverables' ? 'sm:col-span-2' : ''}
            >
              <label
                htmlFor={`brief-${key}`}
                className="block text-xs font-semibold uppercase tracking-wider text-[#55555E]"
              >
                {label}
              </label>
              <Textarea
                id={`brief-${key}`}
                rows={key === 'deliverables' || key === 'overview' ? 3 : 2}
                value={briefDraft[key]}
                onChange={(e) =>
                  setBriefDraft((prev) => ({ ...prev, [key]: e.target.value }))
                }
                className="mt-1.5"
              />
            </div>
          ))}
        </div>

        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEFF5] pt-4">
          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              variant="secondary"
              disabled={busy === 'brief-save'}
              onClick={() => saveBrief(false)}
            >
              {view.brief?.status === 'approved'
                ? `Save as New Version (v${currentBriefVersion + 1})`
                : 'Save Brief Draft'}
            </Button>
            <Button
              type="button"
              disabled={busy === 'brief-pub'}
              onClick={() => saveBrief(true)}
            >
              <FileCheck2 className="h-4 w-4" />
              <span>Publish Brief for Approval</span>
            </Button>
          </div>
        </div>

        {/* Scope Approval Box */}
        <div className="no-print rounded-2xl border border-[#E5E2F2] bg-[#FAFAFD] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#111111]">
                Scope Approval · Brief v{currentBriefVersion}
              </h3>
              <p className="text-xs text-[#666670]">
                Both developer and client must approve this exact version to lock project scope.
              </p>
            </div>
            <div className="flex gap-2">
              <StatusBadge
                tone={devApproved ? 'confirmed' : 'neutral'}
                label={devApproved ? 'Developer Approved ✓' : 'Developer Pending'}
              />
              <StatusBadge
                tone={clientApproved ? 'confirmed' : 'neutral'}
                label={clientApproved ? 'Client Approved ✓' : 'Client Pending'}
              />
            </div>
          </div>

          {view.brief?.status !== 'approved' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <Input
                value={approvalComment}
                onChange={(e) => setApprovalComment(e.target.value)}
                placeholder="Optional sign-off or change-request comment…"
                className="flex-1 min-w-[220px]"
              />
              <Button
                type="button"
                disabled={busy === 'approve-approved' || devApproved}
                onClick={() => submitDeveloperApproval('approved')}
              >
                {devApproved ? 'Developer Approved ✓' : 'Approve Scope (Developer)'}
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={busy === 'approve-changes_requested'}
                onClick={() => submitDeveloperApproval('changes_requested')}
              >
                Request Changes
              </Button>
            </div>
          )}

          {view.approvals.length > 0 && (
            <div className="space-y-2 border-t border-[#EAEAEF] pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                Approval Audit Trail
              </p>
              {view.approvals.map((app) => (
                <div
                  key={app.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <span>
                    <strong>{app.userName}</strong> ({app.party}) —{' '}
                    <span className="font-semibold">{app.decision.replace('_', ' ')}</span>{' '}
                    on v{app.briefVersion}
                    {app.comment ? `: “${app.comment}”` : ''}
                  </span>
                  <span className="font-mono text-[11px] text-[#777777]">
                    {formatDateTime(app.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
