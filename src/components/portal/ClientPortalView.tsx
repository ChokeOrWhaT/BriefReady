'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  FileText,
  Flag,
  HelpCircle,
  List,
  MessageSquare,
  Send,
  Sparkles,
  TrendingUp,
  Upload,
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
import {
  VoiceDictateButton,
  getQuickSuggestions,
} from '@/components/portal/SmartAnswerHelpers';
import type {
  ClientProjectView,
  DocumentCategory,
  ProjectBriefContent,
} from '@/lib/types';

const CLIENT_UPLOAD_CATEGORIES: Array<{ label: string; value: DocumentCategory }> = [
  { label: 'Logo & Brand Assets', value: 'Assets' },
  { label: 'Design / Inspiration', value: 'Design' },
  { label: 'Brief / Requirements Doc', value: 'Brief / Specs' },
  { label: 'Reference Files', value: 'Reference' },
  { label: 'Contract / Quote', value: 'Contract / Quote' },
  { label: 'Other Deliverables', value: 'Deliverables' },
];
import { cn, formatBytes, formatDate, formatDateTime } from '@/lib/utils';

type PortalTab = 'questions' | 'brief' | 'progress' | 'messages';

const BRIEF_SECTIONS: Array<{
  key: keyof ProjectBriefContent;
  label: string;
  hint: string;
  wide?: boolean;
}> = [
  { key: 'overview', label: 'Project Overview', hint: 'What we are building together', wide: true },
  { key: 'deliverables', label: 'What You Will Receive', hint: 'Agreed deliverables', wide: true },
  { key: 'features', label: 'Key Features', hint: 'Core functionality included' },
  { key: 'designRequirements', label: 'Look & Feel', hint: 'Visual & brand direction' },
  { key: 'timeline', label: 'Timeline & Dates', hint: 'Expected milestones' },
  { key: 'constraints', label: 'Budget & Limits', hint: 'Agreed boundaries' },
  { key: 'contentResponsibility', label: 'Who Provides Content', hint: 'Text, photos & logos' },
  { key: 'definitionOfDone', label: 'When It Is Complete', hint: 'Final sign-off criteria' },
  { key: 'openDecisions', label: 'Still To Decide', hint: 'Pending items', wide: true },
];

export function ClientPortalView({ initialView }: { initialView: ClientProjectView }) {
  const router = useRouter();
  const [view, setView] = useState(initialView);

  const unansweredQuestions = useMemo(
    () => view.questions.filter((q) => q.status === 'published' && !q.answer),
    [view.questions]
  );
  const answeredQuestions = useMemo(
    () => view.questions.filter((q) => q.status === 'answered' || Boolean(q.answer)),
    [view.questions]
  );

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
  const briefApproved = view.brief?.status === 'approved';
  const briefReadyForReview =
    view.brief?.status === 'pending_approval' || view.brief?.status === 'changes_requested';

  // Start the client on the single most helpful tab for their current state
  const defaultTab: PortalTab =
    unansweredQuestions.length > 0
      ? 'questions'
      : briefReadyForReview && !clientApproved
        ? 'brief'
        : briefApproved
          ? 'progress'
          : view.questions.length > 0
            ? 'questions'
            : 'brief';

  const [activeTab, setActiveTab] = useState<PortalTab>(defaultTab);
  const [questionViewMode, setQuestionViewMode] = useState<'guided' | 'all'>('guided');
  const [guidedIndex, setGuidedIndex] = useState<number>(0);
  const [answersDraft, setAnswersDraft] = useState<Record<string, string>>({});
  const [messageBody, setMessageBody] = useState('');
  const [approvalComment, setApprovalComment] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Client file / logo upload state
  const [uploadFileObj, setUploadFileObj] = useState<File | null>(null);
  const [uploadCategory, setUploadCategory] = useState<DocumentCategory>('Assets');

  async function handleClientUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadFileObj) return;
    setBusy('upload');
    setError('');
    setNotice('');
    try {
      const fd = new FormData();
      fd.append('file', uploadFileObj);
      fd.append('category', uploadCategory);
      fd.append('sharedWithClient', 'true');
      const res = await fetch(`/api/projects/${view.project.id}/files`, {
        method: 'POST',
        body: fd,
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not upload file');
      if (data.file) {
        setView((prev) => ({
          ...prev,
          files: prev.files.some((f) => f.id === data.file.id)
            ? prev.files
            : [data.file, ...prev.files],
        }));
      }
      setUploadFileObj(null);
      setNotice(`Uploaded "${data.file?.fileName || 'file'}" — your developer can see it right away.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(null);
    }
  }

  const appendAnswerText = (questionId: string, addition: string) => {
    setAnswersDraft((prev) => {
      const existing = (prev[questionId] || '').trim();
      const next = existing ? `${existing}${existing.endsWith('.') ? '' : '.'} ${addition}` : addition;
      return { ...prev, [questionId]: next };
    });
  };

  const safeGuidedIndex = Math.min(
    guidedIndex,
    Math.max(0, unansweredQuestions.length - 1)
  );

  const messagesEndRef = useRef<HTMLDivElement>(null);

  async function refresh(silent = false) {
    try {
      const res = await fetch(`/api/projects/${view.project.id}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && data.access === 'client') {
        setView(data.data as ClientProjectView);
      }
      if (!silent) router.refresh();
    } catch {
      // ignore transient network errors during background sync
    }
  }

  // Silent live sync so new developer messages, questions & updates arrive automatically
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible' && busy === null) {
        void refresh(true);
      }
    }, 3000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.project.id, busy]);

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
    const trimmed = messageBody.trim();
    if (!trimmed) return;
    setBusy('msg');
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ body: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Message failed');

      // Show message INSTANTLY in the thread without waiting for reload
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

      setMessageBody('');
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
          ? `Approval recorded for Scope Brief v${data.brief.version}.`
          : `Change request sent for Scope Brief v${data.brief.version}. Your developer will update it.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval action failed');
    } finally {
      setBusy(null);
    }
  }

  // 4-step journey state
  const step1Done = view.questions.length > 0 && unansweredQuestions.length === 0;
  const step2Done = Boolean(view.brief && (briefReadyForReview || briefApproved));
  const step3Done = briefApproved;
  const step4Done = view.totalTasks > 0 && view.completedTasks === view.totalTasks;

  const journeySteps: Array<{
    number: number;
    title: string;
    subtitle: string;
    done: boolean;
    active: boolean;
    tab: PortalTab;
  }> = [
    {
      number: 1,
      title: 'Answer Questions',
      subtitle:
        unansweredQuestions.length > 0
          ? `${unansweredQuestions.length} waiting`
          : 'All answered',
      done: step1Done,
      active: !step1Done && unansweredQuestions.length > 0,
      tab: 'questions',
    },
    {
      number: 2,
      title: 'Review Scope',
      subtitle: view.brief ? `Brief v${view.brief.version}` : 'In preparation',
      done: step2Done,
      active: step1Done && !step2Done,
      tab: 'brief',
    },
    {
      number: 3,
      title: 'Approve Plan',
      subtitle: briefApproved
        ? 'Approved & locked'
        : clientApproved
          ? 'Waiting on developer'
          : 'Pending sign-off',
      done: step3Done,
      active: step2Done && !step3Done,
      tab: 'brief',
    },
    {
      number: 4,
      title: 'Track Delivery',
      subtitle:
        view.totalTasks > 0 ? `${view.progress}% complete` : 'Starts after approval',
      done: step4Done,
      active: step3Done && !step4Done,
      tab: 'progress',
    },
  ];

  // Next Action banner copy
  const nextAction =
    unansweredQuestions.length > 0
      ? {
          tone: 'amber' as const,
          title: `You have ${unansweredQuestions.length} quick question${unansweredQuestions.length === 1 ? '' : 's'} to answer`,
          body: 'Answering these helps your developer lock down the exact plan with no guesswork.',
          cta: 'Answer questions',
          target: 'questions' as PortalTab,
        }
      : briefReadyForReview && !clientApproved
        ? {
            tone: 'lavender' as const,
            title: `Scope Brief v${view.brief?.version} is ready for your approval`,
            body: 'Take a quick look at what is included and click Approve when everything looks right.',
            cta: 'Review & approve',
            target: 'brief' as PortalTab,
          }
        : briefApproved
          ? {
              tone: 'green' as const,
              title: `Your scope is approved — delivery is ${view.progress}% complete`,
              body: 'Follow live milestones, download shared files, or message your developer anytime.',
              cta: 'View progress',
              target: 'progress' as PortalTab,
            }
          : {
              tone: 'lavender' as const,
              title: 'Everything on your side is up to date',
              body: 'Your developer is preparing the next update. You can review the brief or send a message anytime.',
              cta: 'Send a message',
              target: 'messages' as PortalTab,
            };

  const bannerStyles = {
    amber: 'border-[#FDE68A] bg-[#FFFBEB] text-[#78350F]',
    lavender: 'border-[#DFCEF9] bg-[#F7F3FE] text-[#3B2A72]',
    green: 'border-[#BBF7D0] bg-[#ECFDF5] text-[#14532D]',
  };

  const tabs: Array<{
    id: PortalTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: 'amber' | 'neutral';
  }> = [
    {
      id: 'questions',
      label: 'Questions',
      icon: HelpCircle,
      badge: unansweredQuestions.length > 0 ? unansweredQuestions.length : undefined,
      badgeTone: 'amber',
    },
    { id: 'brief', label: 'Scope Brief', icon: ClipboardCheck },
    {
      id: 'progress',
      label: 'Progress',
      icon: TrendingUp,
      badge: view.totalTasks > 0 ? view.totalTasks : undefined,
      badgeTone: 'neutral',
    },
    {
      id: 'messages',
      label: 'Messages & Files',
      icon: MessageSquare,
      badge: view.files.length > 0 ? view.files.length : undefined,
      badgeTone: 'neutral',
    },
  ];

  const milestones = view.tasks.filter((t) => t.milestone);
  const regularTasks = view.tasks.filter((t) => !t.milestone);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/portal"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777777] hover:text-[#111111]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All my projects</span>
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">
              {view.project.name}
            </h1>
            <StatusBadge
              tone={
                briefApproved
                  ? 'confirmed'
                  : briefReadyForReview
                    ? 'unclear'
                    : 'lavender'
              }
              label={view.lifecycleStatus}
            />
            {view.project.demo && <StatusBadge tone="neutral" label="Sample" />}
          </div>
          <p className="mt-1 text-sm text-[#666670]">
            Managed by <strong className="text-[#111111]">{view.workspaceName}</strong>
          </p>
        </div>

        {/* Simple Progress Pill */}
        <div className="studio-card min-w-[160px] rounded-2xl px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777777]">
              Progress
            </span>
            <span className="font-mono text-sm font-bold text-[#111111]">
              {view.progress}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EFEAFD]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${view.progress}%`,
                background: 'linear-gradient(90deg, #A99AF7, #DDA8F5)',
              }}
            />
          </div>
        </div>
      </div>

      {/* 4-Step Visual Journey */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {journeySteps.map((step) => (
          <button
            key={step.number}
            type="button"
            onClick={() => setActiveTab(step.tab)}
            className={cn(
              'flex items-center gap-3 rounded-2xl border p-3.5 text-left transition cursor-pointer',
              step.active
                ? 'border-[#A99AF7] bg-white shadow-sm'
                : step.done
                  ? 'border-[#BBF7D0] bg-[#F7FCF9]'
                  : 'border-[#EAEAEF] bg-white hover:border-[#D7CEF8]'
            )}
          >
            <span
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                step.done
                  ? 'bg-[#15803D] text-white'
                  : step.active
                    ? 'bg-[#111111] text-white'
                    : 'bg-[#F0EFF6] text-[#666670]'
              )}
            >
              {step.done ? <Check className="h-3.5 w-3.5" /> : step.number}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#111111]">{step.title}</p>
              <p className="truncate text-[11px] text-[#666670]">{step.subtitle}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Single Obvious Next Action Banner */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4',
          bannerStyles[nextAction.tone]
        )}
      >
        <div>
          <p className="text-sm font-bold">{nextAction.title}</p>
          <p className="mt-0.5 text-xs opacity-90">{nextAction.body}</p>
        </div>
        {activeTab !== nextAction.target && (
          <Button
            type="button"
            size="sm"
            onClick={() => setActiveTab(nextAction.target)}
          >
            <span>{nextAction.cta}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {error && <ErrorBanner message={error} />}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-3 text-sm font-medium text-[#15803D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Clean Focused Tab Bar */}
      <nav
        aria-label="Client project sections"
        className="flex gap-1.5 overflow-x-auto rounded-2xl border border-[#EAEAEF] bg-white p-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition cursor-pointer',
                isActive
                  ? 'bg-[#111111] text-white'
                  : 'text-[#666670] hover:bg-[#F5F3FC] hover:text-[#111111]'
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-bold leading-none',
                    isActive
                      ? 'bg-white/20 text-white'
                      : tab.badgeTone === 'amber'
                        ? 'bg-[#FEF3C7] text-[#92400E]'
                        : 'bg-[#F1F0F6] text-[#55555E]'
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: Questions (Voice-First Guided Interview + One-Tap Options) */}
      {activeTab === 'questions' && (
        <div className="space-y-5">
          <Card className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111111]">
                  {unansweredQuestions.length > 0
                    ? `Quick Q&A · ${unansweredQuestions.length} open question${unansweredQuestions.length === 1 ? '' : 's'}`
                    : 'All Questions Answered'}
                </h2>
                <p className="text-xs text-[#666670]">
                  Just <strong>tap a quick option</strong> or <strong>speak your answer</strong> — faster and clearer than a phone call.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {unansweredQuestions.length > 1 && (
                  <div className="inline-flex rounded-xl border border-[#EAEAEF] bg-[#FAFAFC] p-0.5">
                    <button
                      type="button"
                      onClick={() => setQuestionViewMode('guided')}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer',
                        questionViewMode === 'guided'
                          ? 'bg-[#111111] text-white'
                          : 'text-[#666670] hover:text-[#111111]'
                      )}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>One by one</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuestionViewMode('all')}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer',
                        questionViewMode === 'all'
                          ? 'bg-[#111111] text-white'
                          : 'text-[#666670] hover:text-[#111111]'
                      )}
                    >
                      <List className="h-3 w-3" />
                      <span>See all</span>
                    </button>
                  </div>
                )}
                {unansweredQuestions.length === 0 && view.brief && (
                  <Button size="sm" variant="lavender" onClick={() => setActiveTab('brief')}>
                    <span>Next: Review Scope Brief</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>

            {view.questions.length === 0 ? (
              <p className="rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-6 text-center text-sm text-[#777777]">
                No questions have been sent yet. Check back soon or send a voice/text message in the Messages & Files tab.
              </p>
            ) : (
              <div className="space-y-4">
                {unansweredQuestions.length > 0 &&
                  (questionViewMode === 'guided'
                    ? [unansweredQuestions[safeGuidedIndex]]
                    : unansweredQuestions
                  ).map((q, mapIdx) => {
                    const displayIdx =
                      questionViewMode === 'guided' ? safeGuidedIndex : mapIdx;
                    const suggestions = getQuickSuggestions(q.category, q.text);
                    const draft = answersDraft[q.id] || '';
                    return (
                      <div
                        key={q.id}
                        className="rounded-2xl border border-[#DFCEF9] bg-[#FCFBFF] p-5 sm:p-6"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#5C469C]">
                            Question {displayIdx + 1} of {unansweredQuestions.length}
                          </span>
                          <StatusBadge
                            tone={q.priority === 'high' ? 'missing' : 'lavender'}
                            label={q.priority === 'high' ? 'Important' : q.category}
                          />
                        </div>

                        {questionViewMode === 'guided' && unansweredQuestions.length > 1 && (
                          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAFD]">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.round(
                                  ((displayIdx + 1) / unansweredQuestions.length) * 100
                                )}%`,
                                background: 'linear-gradient(90deg, #A99AF7, #DDA8F5)',
                              }}
                            />
                          </div>
                        )}

                        <p className="font-display mt-3 text-lg font-bold leading-snug text-[#111111]">
                          {q.text}
                        </p>

                        {/* 1-Tap Quick-Answer Chips */}
                        <div className="mt-4">
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#777777]">
                            Tap a quick answer (optional)
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {suggestions.map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => appendAnswerText(q.id, chip)}
                                className="rounded-full border border-[#DFDFE8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#222228] transition hover:border-[#A99AF7] hover:bg-[#F5F0FE] hover:text-[#3B2A72] cursor-pointer"
                              >
                                {chip}
                              </button>
                            ))}
                          </div>
                        </div>

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            submitAnswer(q.id);
                          }}
                          className="mt-4 space-y-3"
                        >
                          <Textarea
                            required
                            rows={3}
                            maxLength={2000}
                            value={draft}
                            onChange={(e) =>
                              setAnswersDraft((prev) => ({
                                ...prev,
                                [q.id]: e.target.value,
                              }))
                            }
                            placeholder="Speak your answer or tap an option above — you can edit anything before sending…"
                          />

                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <VoiceDictateButton
                              label="Speak answer"
                              onTranscript={(transcript) =>
                                appendAnswerText(q.id, transcript)
                              }
                            />

                            <div className="flex items-center gap-2">
                              {questionViewMode === 'guided' &&
                                unansweredQuestions.length > 1 && (
                                  <>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      disabled={safeGuidedIndex === 0}
                                      onClick={() =>
                                        setGuidedIndex((i) => Math.max(0, i - 1))
                                      }
                                    >
                                      <ChevronLeft className="h-3.5 w-3.5" />
                                      <span>Back</span>
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      disabled={
                                        safeGuidedIndex >= unansweredQuestions.length - 1
                                      }
                                      onClick={() =>
                                        setGuidedIndex((i) =>
                                          Math.min(unansweredQuestions.length - 1, i + 1)
                                        )
                                      }
                                    >
                                      <span>Skip</span>
                                      <ChevronRight className="h-3.5 w-3.5" />
                                    </Button>
                                  </>
                                )}
                              <Button
                                type="submit"
                                disabled={busy === `q-${q.id}` || !draft.trim()}
                              >
                                <Send className="h-3.5 w-3.5" />
                                <span>
                                  {busy === `q-${q.id}`
                                    ? 'Saving…'
                                    : questionViewMode === 'guided' &&
                                        unansweredQuestions.length > 1
                                      ? 'Send & next'
                                      : 'Send answer'}
                                </span>
                              </Button>
                            </div>
                          </div>
                        </form>
                      </div>
                    );
                  })}

                {answeredQuestions.length > 0 && (
                  <div className="pt-3">
                    <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#777777]">
                      Previously Answered ({answeredQuestions.length})
                    </p>
                    <div className="space-y-2.5">
                      {answeredQuestions.map((q) => (
                        <div
                          key={q.id}
                          className="rounded-xl border border-[#D4F4E1] bg-[#F7FCF9] p-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-[#111111]">
                              {q.text}
                            </p>
                            <StatusBadge tone="confirmed" label="Answered" />
                          </div>
                          <p className="mt-2 text-sm text-[#1F2937]">{q.answer}</p>
                          <p className="mt-1 text-[11px] text-[#15803D]">
                            Sent {formatDateTime(q.answeredAt)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 2: Scope Brief & Sign-Off */}
      {activeTab === 'brief' && (
        <div className="space-y-5">
          {!view.brief ? (
            <Card className="py-12 text-center">
              <p className="font-display text-base font-bold text-[#111111]">
                Your scope brief is being prepared
              </p>
              <p className="mx-auto mt-1 max-w-md text-sm text-[#666670]">
                Once your developer finishes reviewing your request and answers, the full project plan will appear here for sign-off.
              </p>
            </Card>
          ) : (
            <Card className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFEFF5] pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#111111]">
                    Project Scope Brief · v{view.brief.version}
                  </h2>
                  <p className="mt-1 text-sm text-[#666670]">
                    Please check each section below. Once both you and your developer approve, this version is locked so work stays on track.
                  </p>
                </div>
                <StatusBadge
                  tone={briefApproved ? 'confirmed' : 'lavender'}
                  label={
                    briefApproved
                      ? 'Approved & Locked'
                      : view.brief.status.replace('_', ' ')
                  }
                />
              </div>

              {/* Approval Bar (visible at the top for effortless access) */}
              <div className="rounded-2xl border border-[#E5E2F2] bg-[#FAF9FE] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#111111]">
                    Sign-off Status for v{view.brief.version}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge
                      tone={devApproved ? 'confirmed' : 'neutral'}
                      label={devApproved ? 'Developer Approved' : 'Developer Pending'}
                    />
                    <StatusBadge
                      tone={clientApproved ? 'confirmed' : 'unclear'}
                      label={clientApproved ? 'You Approved' : 'Your Approval Needed'}
                    />
                  </div>
                </div>

                {!briefApproved && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <Input
                      value={approvalComment}
                      onChange={(e) => setApprovalComment(e.target.value)}
                      placeholder="Optional note or anything you want changed…"
                      className="flex-1 min-w-[220px]"
                    />
                    <Button
                      type="button"
                      disabled={busy === 'app-approved' || clientApproved}
                      onClick={() => approveBrief('approved')}
                    >
                      <Check className="h-4 w-4" />
                      <span>
                        {clientApproved
                          ? 'Approved'
                          : busy === 'app-approved'
                            ? 'Approving…'
                            : 'Approve Scope'}
                      </span>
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

              {/* Readable Brief Sections */}
              <div className="grid gap-4 sm:grid-cols-2">
                {BRIEF_SECTIONS.map(({ key, label, hint, wide }) => (
                  <div
                    key={key}
                    className={cn(
                      'rounded-2xl border border-[#ECECF4] bg-[#FAFAFC] p-4',
                      wide && 'sm:col-span-2'
                    )}
                  >
                    <p className="text-xs font-bold text-[#111111]">{label}</p>
                    <p className="text-[11px] text-[#777777]">{hint}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#222228]">
                      {view.brief!.content[key]}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 3: Progress & Milestones */}
      {activeTab === 'progress' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#111111]">
                    Delivery Progress
                  </h2>
                  <p className="text-xs text-[#666670]">
                    {view.completedTasks} of {view.totalTasks} tasks completed
                  </p>
                </div>
                <span className="font-display text-3xl font-bold text-[#111111]">
                  {view.progress}%
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-[#EFEAFD]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${view.progress}%`,
                    background: 'linear-gradient(90deg, #A99AF7, #DDA8F5)',
                  }}
                />
              </div>

              {view.tasks.length === 0 ? (
                <p className="rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-5 text-center text-sm text-[#777777]">
                  Tasks and milestones will appear here once delivery begins.
                </p>
              ) : (
                <div className="space-y-4 pt-2">
                  {milestones.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#5C469C]">
                        Key Milestones
                      </p>
                      {milestones.map((t) => (
                        <div
                          key={t.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DDF9] bg-[#FCFBFF] p-3.5"
                        >
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#111111]">
                              <Flag className="h-3.5 w-3.5 text-[#7E6BC4]" />
                              <span className="truncate">{t.title}</span>
                            </p>
                            {t.dueDate && (
                              <p className="mt-0.5 text-xs text-[#666670]">
                                Target date: {formatDate(t.dueDate)}
                              </p>
                            )}
                          </div>
                          <StatusBadge
                            tone={
                              t.status === 'Completed'
                                ? 'confirmed'
                                : t.status === 'In Progress' || t.status === 'Under Review'
                                  ? 'lavender'
                                  : 'neutral'
                            }
                            label={t.status}
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {regularTasks.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#777777]">
                        Tasks
                      </p>
                      {regularTasks.map((t) => (
                        <div
                          key={t.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#111111]">
                              {t.title}
                            </p>
                            {t.dueDate && (
                              <p className="text-[11px] text-[#777777]">
                                Due {formatDate(t.dueDate)}
                              </p>
                            )}
                          </div>
                          <StatusBadge
                            tone={
                              t.status === 'Completed'
                                ? 'confirmed'
                                : t.status === 'In Progress' || t.status === 'Under Review'
                                  ? 'lavender'
                                  : 'neutral'
                            }
                            label={t.status}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>

          <div className="space-y-5 lg:col-span-5">
            {view.latestAnalysis && (
              <Card className="space-y-3">
                <h2 className="font-display text-base font-bold text-[#111111]">
                  Confirmed Requirements ({view.latestAnalysis.confirmed.length})
                </h2>
                <p className="text-xs text-[#666670]">
                  Every item below is verified directly against your request or answers.
                </p>
                {view.latestAnalysis.confirmed.length === 0 ? (
                  <p className="text-xs text-[#777777]">
                    Confirmed items will appear after your answers are reviewed.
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
                          “{c.quote}”
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Messages & Shared Files */}
      {activeTab === 'messages' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-7">
            <div>
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#111111]">
                <MessageSquare className="h-4 w-4 text-[#A99AF7]" />
                Direct Chat with Your Developer
              </h2>
              <p className="text-xs text-[#666670]">
                Ask a quick question or share extra context anytime.
              </p>
            </div>

            <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
              {view.messages.length === 0 ? (
                <p className="rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-5 text-center text-sm text-[#777777]">
                  No messages yet. Send a message below.
                </p>
              ) : (
                view.messages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      'rounded-2xl border p-3.5 text-sm',
                      m.senderRole === 'client'
                        ? 'ml-6 border-[#D4F4E1] bg-[#F7FCF9]'
                        : 'mr-6 border-[#ECECF4] bg-[#FAFAFC]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#111111]">
                        {m.senderRole === 'client' ? 'You' : m.senderName}
                      </span>
                      <span className="font-mono text-[11px] text-[#888894]">
                        {formatDateTime(m.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-[#222228]">{m.body}</p>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={sendClientMessage}
              className="space-y-2.5 border-t border-[#EFEFF5] pt-3"
            >
              <Textarea
                rows={2}
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendClientMessage(e as unknown as React.FormEvent);
                  }
                }}
                placeholder="Speak or type a message (Enter to send)…"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <VoiceDictateButton
                  label="Speak message"
                  onTranscript={(transcript) =>
                    setMessageBody((prev) =>
                      prev.trim() ? `${prev.trim()} ${transcript}` : transcript
                    )
                  }
                />
                <Button type="submit" disabled={busy === 'msg' || !messageBody.trim()}>
                  <Send className="h-3.5 w-3.5" />
                  <span>{busy === 'msg' ? 'Sending…' : 'Send message'}</span>
                </Button>
              </div>
            </form>
          </Card>

          <Card className="space-y-4 lg:col-span-5">
            <div>
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#111111]">
                <FileText className="h-4 w-4 text-[#A99AF7]" />
                Logo & Project Files ({view.files.length})
              </h2>
              <p className="text-xs text-[#666670]">
                Upload your logo, brand assets, photos, or reference docs — your developer sees them immediately.
              </p>
            </div>

            {/* Client Upload Box */}
            <form
              onSubmit={(e) => void handleClientUpload(e)}
              className="space-y-3 rounded-2xl border border-dashed border-[#C9A8FF] bg-[#FCFBFF] p-4"
            >
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#4B3984]">
                <Upload className="h-3.5 w-3.5" />
                Upload a file for your developer
              </p>
              <Select
                aria-label="What are you uploading?"
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value as DocumentCategory)}
              >
                {CLIENT_UPLOAD_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
              <input
                type="file"
                accept=".pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg,.webp"
                onChange={(e) => setUploadFileObj(e.target.files?.[0] || null)}
                className="block w-full text-xs text-[#55555E] file:mr-3 file:rounded-lg file:border file:border-[#DFDFE8] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#111111] cursor-pointer"
              />
              <Button
                type="submit"
                size="sm"
                className="w-full"
                disabled={!uploadFileObj || busy === 'upload'}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{busy === 'upload' ? 'Uploading…' : 'Upload to project'}</span>
              </Button>
              <p className="text-[10.5px] text-[#777777]">
                PDF, DOCX, XLSX, PPTX, PNG, JPG, WEBP · Max 10 MB
              </p>
            </form>

            {view.files.length === 0 ? (
              <p className="rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-4 text-center text-xs text-[#777777]">
                No files uploaded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {view.files.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#111111]">
                        {f.fileName}
                      </p>
                      <p className="text-xs text-[#777777]">
                        {f.category || 'Brief / Specs'} · {formatBytes(f.sizeBytes)}
                      </p>
                    </div>
                    <a
                      href={`/api/projects/${view.project.id}/files/${f.id}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#DFDFE8] bg-white px-3 py-2 text-xs font-semibold text-[#111111] transition hover:border-[#C9A8FF]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download</span>
                    </a>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
