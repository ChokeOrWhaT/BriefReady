'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckSquare, Flag, Plus, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  ErrorBanner,
  Input,
  Select,
  StatusBadge,
  Textarea,
} from '@/components/ui/primitives';
import type { DeveloperProjectView, TaskPriority, TaskStatus } from '@/lib/types';
import { formatDate } from '@/lib/utils';

const TASK_STATUSES: TaskStatus[] = [
  'Not Started',
  'In Progress',
  'Under Review',
  'Completed',
  'Blocked',
];

export function TasksWorkspace({ initialView }: { initialView: DeveloperProjectView }) {
  const router = useRouter();
  const [view, setView] = useState(initialView);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [milestone, setMilestone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function refresh() {
    const res = await fetch(`/api/projects/${view.project.id}`);
    const data = await res.json();
    if (res.ok && data.access === 'developer') {
      setView(data.data as DeveloperProjectView);
    }
    router.refresh();
  }

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          priority,
          assigneeId: assigneeId || null,
          dueDate: dueDate || null,
          milestone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create task');
      setTitle('');
      setDescription('');
      setDueDate('');
      setMilestone(false);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Task creation failed');
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(taskId: string, status: TaskStatus) {
    setError('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    }
  }

  async function removeTask(taskId: string) {
    setError('');
    try {
      const res = await fetch(`/api/projects/${view.project.id}/tasks/${taskId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Delete failed');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  const staffMembers = view.members.filter((m) => m.role !== 'client');

  return (
    <div className="space-y-6">
      {error && <ErrorBanner message={error} />}

      {/* Live Progress Card */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111111]">
              Delivery Progress
            </h2>
            <p className="text-xs text-[#666670]">
              Calculated directly from completed tasks ({view.completedTasks} of {view.totalTasks}). Separate from formal client brief approval.
            </p>
          </div>
          <span className="font-mono text-2xl font-bold text-[#111111]">
            {view.progress}%
          </span>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EFEAFD]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${view.progress}%`,
              background: 'linear-gradient(90deg, #A99AF7, #DDA8F5)',
            }}
          />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Create Task Form */}
        <Card className="lg:col-span-4 h-fit">
          <h3 className="font-display flex items-center gap-2 text-base font-bold text-[#111111]">
            <Plus className="h-4 w-4 text-[#A99AF7]" />
            Add Task or Milestone
          </h3>
          <form onSubmit={addTask} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="t-title" className="block text-xs font-semibold text-[#33333A]">
                Title *
              </label>
              <Input
                id="t-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Build checkout API"
                className="mt-1"
              />
            </div>

            <div>
              <label htmlFor="t-desc" className="block text-xs font-semibold text-[#33333A]">
                Description
              </label>
              <Textarea
                id="t-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Acceptance notes or technical checklist"
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="t-pri" className="block text-xs font-semibold text-[#33333A]">
                  Priority
                </label>
                <Select
                  id="t-pri"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="mt-1"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </Select>
              </div>
              <div>
                <label htmlFor="t-due" className="block text-xs font-semibold text-[#33333A]">
                  Due date
                </label>
                <Input
                  id="t-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <label htmlFor="t-assignee" className="block text-xs font-semibold text-[#33333A]">
                Assign to
              </label>
              <Select
                id="t-assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="mt-1"
              >
                <option value="">Unassigned</option>
                {staffMembers.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.fullName}
                  </option>
                ))}
              </Select>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#33333A] cursor-pointer">
              <input
                type="checkbox"
                checked={milestone}
                onChange={(e) => setMilestone(e.target.checked)}
                className="h-4 w-4 rounded border-[#CFCFD9]"
              />
              <span>Mark as client-visible Milestone</span>
            </label>

            <Button type="submit" disabled={busy} className="w-full">
              Create task
            </Button>
          </form>
        </Card>

        {/* Task List */}
        <Card className="lg:col-span-8 space-y-3">
          <h3 className="font-display flex items-center gap-2 text-base font-bold text-[#111111]">
            <CheckSquare className="h-4 w-4 text-[#A99AF7]" />
            Project Tasks ({view.tasks.length})
          </h3>

          {view.tasks.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#777777]">
              No tasks created yet. Add your first delivery task on the left.
            </p>
          ) : (
            <div className="space-y-2.5">
              {view.tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECECF4] bg-[#FAFAFC] p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {t.milestone && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E9DDFB] px-2 py-0.5 text-[10px] font-bold text-[#4D348B]">
                          <Flag className="h-2.5 w-2.5" /> Milestone
                        </span>
                      )}
                      <span className="text-sm font-semibold text-[#111111]">
                        {t.title}
                      </span>
                      <StatusBadge
                        tone={
                          t.status === 'Completed'
                            ? 'confirmed'
                            : t.status === 'Blocked'
                              ? 'missing'
                              : t.status === 'In Progress' || t.status === 'Under Review'
                                ? 'lavender'
                                : 'neutral'
                        }
                        label={t.status}
                      />
                    </div>
                    {t.description && (
                      <p className="mt-1 text-xs text-[#666670]">{t.description}</p>
                    )}
                    <p className="mt-1 text-[11px] text-[#777777]">
                      Priority: {t.priority}
                      {t.assigneeName ? ` · Assigned: ${t.assigneeName}` : ''}
                      {t.dueDate ? ` · Due: ${formatDate(t.dueDate)}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Select
                      aria-label={`Status for ${t.title}`}
                      value={t.status}
                      onChange={(e) => changeStatus(t.id, e.target.value as TaskStatus)}
                      className="w-36 text-xs"
                    >
                      {TASK_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>

                    <button
                      type="button"
                      onClick={() => removeTask(t.id)}
                      aria-label={`Delete ${t.title}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
