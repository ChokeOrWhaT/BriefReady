import type {
  BriefApproval,
  ClientProjectView,
  DeveloperProjectView,
  ProjectLifecycleStatus,
  ProjectRole,
  TaskItem,
  WorkspaceRole,
} from '@/lib/types';

export class ForbiddenError extends Error {
  readonly status = 403;
  constructor(message = 'You do not have permission to perform this action.') {
    super(message);
  }
}

export class UnauthorizedError extends Error {
  readonly status = 401;
  constructor(message = 'Authentication is required.') {
    super(message);
  }
}

export class NotFoundError extends Error {
  readonly status = 404;
  constructor(message = 'Resource not found.') {
    super(message);
  }
}

export class BadRequestError extends Error {
  readonly status = 400;
  constructor(message = 'Invalid request.') {
    super(message);
  }
}

export function isStaffRole(role: ProjectRole | null | undefined): boolean {
  return (
    role === 'owner' ||
    role === 'admin' ||
    role === 'project_manager' ||
    role === 'developer' ||
    role === 'designer' ||
    role === 'viewer'
  );
}

export function canEditProject(role: ProjectRole | null | undefined): boolean {
  return (
    role === 'owner' ||
    role === 'admin' ||
    role === 'project_manager' ||
    role === 'developer'
  );
}

export function canManageDelivery(role: ProjectRole | null | undefined): boolean {
  return (
    role === 'owner' ||
    role === 'admin' ||
    role === 'project_manager' ||
    role === 'developer' ||
    role === 'designer'
  );
}

export function canManageWorkspace(role: WorkspaceRole | null | undefined): boolean {
  return role === 'owner' || role === 'admin';
}

export function canCreateWorkspaceProject(role: WorkspaceRole | null | undefined): boolean {
  return role !== null && role !== undefined && role !== 'viewer';
}

export function computeTaskProgress(tasks: TaskItem[]): {
  progress: number;
  completedTasks: number;
  totalTasks: number;
} {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  return { progress, completedTasks, totalTasks };
}

export function computeLifecycleStatus({
  versionsCount,
  briefStatus,
  tasks,
}: {
  versionsCount: number;
  briefStatus: string | null;
  tasks: TaskItem[];
}): ProjectLifecycleStatus {
  if (tasks.length > 0 && tasks.every((t) => t.status === 'Completed')) {
    return 'Completed';
  }
  if (briefStatus === 'approved') {
    return tasks.length > 0 ? 'In delivery' : 'Approved';
  }
  if (briefStatus === 'pending_approval' || briefStatus === 'changes_requested') {
    return 'Awaiting approval';
  }
  if (versionsCount > 0) {
    return 'Clarifying';
  }
  return 'Draft';
}

/**
 * Redacts a full developer project bundle down to what a client is strictly allowed to see:
 * - No developerRecommendations
 * - No unverified requirements
 * - No draft questions
 * - No internal developer notes / messages
 * - No unshared files
 * - No internal-only activity logs
 */
export function redactProjectForClient(full: DeveloperProjectView): ClientProjectView {
  const latest = full.versions[full.versions.length - 1] ?? null;

  return {
    project: full.project,
    workspaceName: full.workspace.name,
    currentRole: 'client',
    lifecycleStatus: full.lifecycleStatus,
    progress: full.progress,
    completedTasks: full.completedTasks,
    totalTasks: full.totalTasks,
    openQuestions: full.questions.filter((q) => q.status === 'published').length,
    originalRequest: full.originalRequest,
    latestAnalysis: latest
      ? {
          id: latest.id,
          version: latest.version,
          mode: latest.mode,
          provider: latest.provider,
          confirmed: latest.confirmed,
          unclear: latest.unclear,
          missing: latest.missing,
          changes: latest.changes,
          createdAt: latest.createdAt,
        }
      : null,
    questions: full.questions.filter((q) => q.status !== 'draft'),
    messages: full.messages.filter((m) => !m.isInternalNote),
    brief: full.brief,
    approvals: full.approvals,
    tasks: full.tasks,
    files: full.files.filter((f) => f.sharedWithClient),
    activity: full.activity.filter((a) => a.visibleToClient),
  };
}

export function getLatestVersionApprovals(
  approvals: BriefApproval[],
  briefVersion: number
): { developer: BriefApproval | null; client: BriefApproval | null } {
  const forVersion = approvals.filter((a) => a.briefVersion === briefVersion);
  const dev = [...forVersion].reverse().find((a) => a.party === 'developer') ?? null;
  const cli = [...forVersion].reverse().find((a) => a.party === 'client') ?? null;
  return { developer: dev, client: cli };
}
