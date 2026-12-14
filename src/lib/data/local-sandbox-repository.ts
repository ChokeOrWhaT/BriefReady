import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getAIProvider } from '@/lib/ai/anthropic';
import { SAMPLE_CLIENT_REQUEST, type SourceSegment } from '@/lib/analysis/scanner';
import {
  buildBriefFromAnalysis,
  computeAnalysisDiff,
  verifyAndMergeAnalysis,
} from '@/lib/analysis/verifier';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  canCreateWorkspaceProject,
  canEditProject,
  canManageDelivery,
  canManageWorkspace,
  computeLifecycleStatus,
  computeTaskProgress,
  getLatestVersionApprovals,
  isStaffRole,
  redactProjectForClient,
} from '@/lib/auth/permissions';
import {
  clearSandboxSessionCookie,
  hashPassword,
  readSandboxSessionUserId,
  setSandboxSessionCookie,
  verifyPassword,
} from '@/lib/auth/session-cookie';
import { getAppUrl } from '@/lib/env';
import type {
  ActivityLog,
  AnalysisVersion,
  BriefApproval,
  ClarificationMessage,
  OriginalRequest,
  Profile,
  Project,
  ProjectBrief,
  ProjectInvitation,
  ProjectMember,
  ProjectRole,
  ProjectSummary,
  Question,
  ResourceFile,
  TaskItem,
  Workspace,
  WorkspaceInvitation,
  WorkspaceMember,
} from '@/lib/types';
import type {
  ActivityWithProject,
  AssignProjectMemberInput,
  BriefApprovalInput,
  BriefReadyRepository,
  CreateMessageInput,
  CreateProjectInput,
  CreateQuestionInput,
  CreateTaskInput,
  FileDownloadResult,
  InvitationPreview,
  LoginInput,
  ProjectForUserResult,
  ProjectInviteInput,
  RegisterInput,
  ResetPasswordInput,
  SubmitAnswerInput,
  TaskWithProject,
  UpdateBriefInput,
  UpdateProfileInput,
  UpdateTaskInput,
  UploadFileInput,
  WorkspaceInviteInput,
} from './types';

interface StoredProfile extends Profile {
  passwordHash: string;
}

interface PasswordResetToken {
  token: string;
  userId: string;
  expiresAt: string;
}

interface EmailVerifyToken {
  token: string;
  userId: string;
  email: string;
  expiresAt: string;
}

interface SandboxStore {
  profiles: StoredProfile[];
  workspaces: Workspace[];
  workspaceMembers: WorkspaceMember[];
  workspaceInvitations: WorkspaceInvitation[];
  projects: Project[];
  projectMembers: ProjectMember[];
  projectInvitations: ProjectInvitation[];
  originalRequests: OriginalRequest[];
  analysisVersions: AnalysisVersion[];
  questions: Question[];
  messages: ClarificationMessage[];
  briefs: ProjectBrief[];
  approvals: BriefApproval[];
  tasks: TaskItem[];
  files: ResourceFile[];
  activity: ActivityLog[];
  resetTokens: PasswordResetToken[];
  emailVerifyTokens: EmailVerifyToken[];
}

function getStorePath(): string {
  if (process.env.SANDBOX_DATA_FILE?.trim()) {
    return path.resolve(process.env.SANDBOX_DATA_FILE.trim());
  }
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), 'briefready-data', 'briefready-store.json');
  }
  return path.join(process.cwd(), 'data', 'briefready-store.json');
}

function getFilesDir(): string {
  return path.join(path.dirname(getStorePath()), 'uploads');
}

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'workspace'}-${crypto.randomBytes(2).toString('hex')}`;
}

function toPublicProfile(p: StoredProfile): Profile {
  const { passwordHash: _passwordHash, ...profile } = p;
  void _passwordHash;
  return profile;
}

function nowIso(): string {
  return new Date().toISOString();
}

function createSeedStore(): SandboxStore {
  const createdAt = nowIso();
  const devId = 'demo-dev-0001';
  const clientId = 'demo-client-0001';
  const wsId = 'demo-ws-0001';
  const projectId = 'demo-proj-0001';
  const reqId = 'demo-req-0001';

  const devProfile: StoredProfile = {
    id: devId,
    email: 'dev@briefready.demo',
    fullName: 'Alex Mercer',
    persona: 'individual_developer',
    emailVerified: true,
    passwordHash: hashPassword('Password123!'),
    createdAt,
    updatedAt: createdAt,
  };

  const clientProfile: StoredProfile = {
    id: clientId,
    email: 'client@briefready.demo',
    fullName: 'Maya Lin',
    persona: 'client',
    emailVerified: true,
    passwordHash: hashPassword('Password123!'),
    createdAt,
    updatedAt: createdAt,
  };

  const workspace: Workspace = {
    id: wsId,
    name: 'Mercer Digital Studio',
    slug: 'mercer-digital-studio',
    ownerId: devId,
    createdAt,
  };

  const project: Project = {
    id: projectId,
    workspaceId: wsId,
    name: 'Artisan Bakery Storefront',
    clientName: 'Maya Lin',
    clientEmail: 'client@briefready.demo',
    description: 'Sample online storefront project with initial vague request.',
    createdBy: devId,
    demo: true,
    createdAt,
    updatedAt: createdAt,
  };

  const originalRequest: OriginalRequest = {
    id: reqId,
    projectId,
    text: SAMPLE_CLIENT_REQUEST,
    createdBy: devId,
    createdAt,
  };

  const segments: SourceSegment[] = [
    { sourceType: 'original_request', sourceId: reqId, text: SAMPLE_CLIENT_REQUEST },
  ];

  const verified = verifyAndMergeAnalysis({
    segments,
    aiResult: null,
    mode: 'Local rule-based scanner (Sample Data)',
    provider: 'local_scanner',
  });

  const v1: AnalysisVersion = {
    id: 'demo-analysis-v1',
    projectId,
    version: 1,
    mode: verified.mode,
    provider: verified.provider,
    answersUsedCount: 0,
    confirmed: verified.confirmed,
    unverified: verified.unverified,
    unclear: verified.unclear,
    missing: verified.missing,
    developerRecommendations: verified.developerRecommendations,
    changes: ['Initial baseline analysis from original client request.'],
    reviewedBy: devId,
    reviewedAt: createdAt,
    createdAt,
  };

  const questions: Question[] = verified.suggestedQuestions.slice(0, 4).map((q, idx) => ({
    id: `demo-q-${idx + 1}`,
    projectId,
    analysisVersionId: v1.id,
    text: q.text,
    priority: q.priority,
    category: q.category,
    requirementRef: q.requirementRef,
    status: idx < 2 ? 'published' : 'draft',
    answer: null,
    answeredBy: null,
    answeredByName: null,
    answeredAt: null,
    createdAt,
  }));

  const brief: ProjectBrief = {
    id: 'demo-brief-0001',
    projectId,
    version: 1,
    status: 'draft',
    content: buildBriefFromAnalysis(project.description, verified),
    publishedForApprovalAt: null,
    publishedBy: null,
    lockedAt: null,
    history: [],
    createdAt,
    updatedAt: createdAt,
  };

  const tasks: TaskItem[] = [
    {
      id: 'demo-task-1',
      projectId,
      title: 'Confirm launch scope & page list',
      description: 'Review client answers and lock v1 brief.',
      priority: 'High',
      status: 'In Progress',
      assigneeId: devId,
      assigneeName: devProfile.fullName,
      dueDate: new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10),
      milestone: true,
      createdBy: devId,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 'demo-task-2',
      projectId,
      title: 'Build responsive storefront homepage',
      description: 'Implement hero, product grid, and navigation.',
      priority: 'Medium',
      status: 'Not Started',
      assigneeId: devId,
      assigneeName: devProfile.fullName,
      dueDate: new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10),
      milestone: false,
      createdBy: devId,
      createdAt,
      updatedAt: createdAt,
    },
  ];

  return {
    profiles: [devProfile, clientProfile],
    workspaces: [workspace],
    workspaceMembers: [
      {
        id: 'demo-wsm-1',
        workspaceId: wsId,
        userId: devId,
        email: devProfile.email,
        fullName: devProfile.fullName,
        role: 'owner',
        createdAt,
      },
    ],
    workspaceInvitations: [],
    projects: [project],
    projectMembers: [
      {
        id: 'demo-pm-1',
        projectId,
        userId: devId,
        email: devProfile.email,
        fullName: devProfile.fullName,
        role: 'owner',
        addedBy: devId,
        createdAt,
      },
      {
        id: 'demo-pm-2',
        projectId,
        userId: clientId,
        email: clientProfile.email,
        fullName: clientProfile.fullName,
        role: 'client',
        addedBy: devId,
        createdAt,
      },
    ],
    projectInvitations: [],
    originalRequests: [originalRequest],
    analysisVersions: [v1],
    questions,
    messages: [
      {
        id: 'demo-msg-1',
        projectId,
        senderId: devId,
        senderName: devProfile.fullName,
        senderRole: 'owner',
        body: 'Welcome to BriefReady! I have published the top clarification questions for your review.',
        questionId: null,
        requirementRef: null,
        attachmentResourceId: null,
        isInternalNote: false,
        createdAt,
      },
      {
        id: 'demo-msg-2',
        projectId,
        senderId: devId,
        senderName: devProfile.fullName,
        senderRole: 'owner',
        body: 'Internal note: confirm payment gateway fees before locking checkout estimate.',
        questionId: null,
        requirementRef: null,
        attachmentResourceId: null,
        isInternalNote: true,
        createdAt,
      },
    ],
    briefs: [brief],
    approvals: [],
    tasks,
    files: [],
    activity: [
      {
        id: 'demo-act-1',
        projectId,
        actorId: devId,
        actorName: devProfile.fullName,
        actorRole: 'owner',
        action: 'project_created',
        summary: 'Created sample project "Artisan Bakery Storefront".',
        visibleToClient: true,
        createdAt,
      },
      {
        id: 'demo-act-2',
        projectId,
        actorId: devId,
        actorName: devProfile.fullName,
        actorRole: 'owner',
        action: 'analysis_completed',
        summary: 'Completed analysis v1 using local scanner.',
        visibleToClient: true,
        createdAt,
      },
    ],
    resetTokens: [],
    emailVerifyTokens: [],
  };
}

export class LocalSandboxRepository implements BriefReadyRepository {
  readonly backendMode = 'local_sandbox' as const;

  private loadStore(): SandboxStore {
    const storePath = getStorePath();
    if (!fs.existsSync(storePath)) {
      const seed = createSeedStore();
      this.saveStore(seed);
      return seed;
    }
    const raw = fs.readFileSync(storePath, 'utf8');
    return JSON.parse(raw) as SandboxStore;
  }

  private saveStore(store: SandboxStore): void {
    const storePath = getStorePath();
    fs.mkdirSync(path.dirname(storePath), { recursive: true });
    fs.writeFileSync(storePath, JSON.stringify(store, null, 2), 'utf8');
  }

  private findProfile(store: SandboxStore, userId: string): StoredProfile {
    const profile = store.profiles.find((p) => p.id === userId);
    if (!profile) {
      throw new UnauthorizedError('User session not found.');
    }
    return profile;
  }

  private getProjectRole(
    store: SandboxStore,
    userId: string,
    projectId: string
  ): ProjectRole | null {
    const member = store.projectMembers.find(
      (m) => m.projectId === projectId && m.userId === userId
    );
    return member?.role ?? null;
  }

  private requireProjectAccess(
    store: SandboxStore,
    userId: string,
    projectId: string
  ): { project: Project; role: ProjectRole; profile: StoredProfile } {
    const profile = this.findProfile(store, userId);
    const project = store.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new NotFoundError('Project not found.');
    }
    const role = this.getProjectRole(store, userId, projectId);
    if (!role) {
      throw new ForbiddenError('You do not have access to this project.');
    }
    return { project, role, profile };
  }

  private logActivity(
    store: SandboxStore,
    projectId: string,
    actor: StoredProfile,
    actorRole: ProjectRole | 'system',
    action: string,
    summary: string,
    visibleToClient: boolean
  ): void {
    store.activity.push({
      id: crypto.randomUUID(),
      projectId,
      actorId: actor.id,
      actorName: actor.fullName,
      actorRole,
      action,
      summary,
      visibleToClient,
      createdAt: nowIso(),
    });
  }

  private buildDeveloperProjectView(
    store: SandboxStore,
    project: Project,
    role: ProjectRole
  ) {
    const workspace = store.workspaces.find((w) => w.id === project.workspaceId);
    if (!workspace) throw new NotFoundError('Workspace not found.');

    const tasks = store.tasks
      .filter((t) => t.projectId === project.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const versions = store.analysisVersions
      .filter((v) => v.projectId === project.id)
      .sort((a, b) => a.version - b.version);
    const questions = store.questions
      .filter((q) => q.projectId === project.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const messages = store.messages
      .filter((m) => m.projectId === project.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const brief = store.briefs.find((b) => b.projectId === project.id) ?? null;
    const approvals = store.approvals
      .filter((a) => a.projectId === project.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const files = store.files
      .filter((f) => f.projectId === project.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const members = store.projectMembers.filter((m) => m.projectId === project.id);
    const invitations = store.projectInvitations
      .filter((i) => i.projectId === project.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const activity = store.activity
      .filter((a) => a.projectId === project.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const originalRequest =
      store.originalRequests.find((r) => r.projectId === project.id) ?? null;

    const { progress, completedTasks, totalTasks } = computeTaskProgress(tasks);
    const lifecycleStatus = computeLifecycleStatus({
      versionsCount: versions.length,
      briefStatus: brief?.status ?? null,
      tasks,
    });

    return {
      project,
      workspace,
      currentRole: role,
      lifecycleStatus,
      progress,
      completedTasks,
      totalTasks,
      openQuestions: questions.filter((q) => q.status === 'published').length,
      originalRequest,
      versions,
      questions,
      messages,
      brief,
      approvals,
      tasks,
      files,
      members,
      invitations,
      activity,
    };
  }

  // ---------------------------------------------------------------------------
  // Auth & Profile
  // ---------------------------------------------------------------------------

  async getSessionUser(): Promise<Profile | null> {
    const userId = await readSandboxSessionUserId();
    if (!userId) return null;
    const store = this.loadStore();
    const profile = store.profiles.find((p) => p.id === userId);
    return profile ? toPublicProfile(profile) : null;
  }

  async register(
    input: RegisterInput
  ): Promise<{ user: Profile; invitedProjectId: string | null }> {
    const store = this.loadStore();
    const emailNorm = input.email.trim().toLowerCase();

    if (store.profiles.some((p) => p.email.toLowerCase() === emailNorm)) {
      throw new BadRequestError('An account with this email already exists.');
    }

    const now = nowIso();
    const userId = crypto.randomUUID();
    const profile: StoredProfile = {
      id: userId,
      email: emailNorm,
      fullName: input.fullName.trim(),
      persona: input.persona,
      emailVerified: true,
      passwordHash: hashPassword(input.password),
      createdAt: now,
      updatedAt: now,
    };
    store.profiles.push(profile);

    let invitedProjectId: string | null = null;

    if (input.inviteToken) {
      const invite = store.projectInvitations.find(
        (i) => i.token === input.inviteToken && i.status === 'pending'
      );
      if (!invite) {
        throw new BadRequestError('Invitation link is invalid or no longer active.');
      }
      if (new Date(invite.expiresAt).getTime() < Date.now()) {
        invite.status = 'expired';
        this.saveStore(store);
        throw new BadRequestError('This invitation link has expired.');
      }
      if (invite.email.toLowerCase() !== emailNorm) {
        throw new ForbiddenError(
          `This invitation is strictly bound to ${invite.email}.`
        );
      }
      invite.status = 'accepted';
      store.projectMembers.push({
        id: crypto.randomUUID(),
        projectId: invite.projectId,
        userId,
        email: emailNorm,
        fullName: profile.fullName,
        role: invite.role,
        addedBy: invite.invitedBy,
        createdAt: now,
      });
      invitedProjectId = invite.projectId;
      this.logActivity(
        store,
        invite.projectId,
        profile,
        invite.role,
        'member_joined',
        `${profile.fullName} accepted the project invitation as ${invite.role}.`,
        true
      );
    }

    // Create default workspace for non-client users
    if (input.persona !== 'client') {
      const wsName =
        input.workspaceName?.trim() || `${profile.fullName.split(' ')[0]}'s Workspace`;
      const ws: Workspace = {
        id: crypto.randomUUID(),
        name: wsName,
        slug: slugify(wsName),
        ownerId: userId,
        createdAt: now,
      };
      store.workspaces.push(ws);
      store.workspaceMembers.push({
        id: crypto.randomUUID(),
        workspaceId: ws.id,
        userId,
        email: emailNorm,
        fullName: profile.fullName,
        role: 'owner',
        createdAt: now,
      });
    }

    this.saveStore(store);
    await setSandboxSessionCookie(userId);
    return { user: toPublicProfile(profile), invitedProjectId };
  }

  async login(input: LoginInput): Promise<Profile> {
    const store = this.loadStore();
    const emailNorm = input.email.trim().toLowerCase();
    const profile = store.profiles.find((p) => p.email.toLowerCase() === emailNorm);
    if (!profile || !verifyPassword(input.password, profile.passwordHash)) {
      throw new UnauthorizedError('Invalid email or password.');
    }
    await setSandboxSessionCookie(profile.id);
    return toPublicProfile(profile);
  }

  async logout(): Promise<void> {
    await clearSandboxSessionCookie();
  }

  async requestPasswordReset(
    email: string
  ): Promise<{ ok: boolean; resetUrl?: string; message: string }> {
    const store = this.loadStore();
    const emailNorm = email.trim().toLowerCase();
    const profile = store.profiles.find((p) => p.email.toLowerCase() === emailNorm);
    if (!profile) {
      return {
        ok: true,
        message: 'If an account matches that email, a reset link has been generated.',
      };
    }
    const token = crypto.randomBytes(24).toString('hex');
    store.resetTokens.push({
      token,
      userId: profile.id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    });
    this.saveStore(store);
    return {
      ok: true,
      resetUrl: `${getAppUrl()}/reset-password?token=${token}`,
      message: 'Local sandbox reset link generated.',
    };
  }

  async resetPassword(input: ResetPasswordInput): Promise<void> {
    const store = this.loadStore();
    if (!input.token) {
      throw new BadRequestError('Reset token is required.');
    }
    const record = store.resetTokens.find((t) => t.token === input.token);
    if (!record || new Date(record.expiresAt).getTime() < Date.now()) {
      throw new BadRequestError('Reset link is invalid or expired.');
    }
    const profile = this.findProfile(store, record.userId);
    profile.passwordHash = hashPassword(input.password);
    profile.updatedAt = nowIso();
    store.resetTokens = store.resetTokens.filter((t) => t.token !== input.token);
    this.saveStore(store);
  }

  async verifyEmailToken(token: string): Promise<{ ok: boolean; email?: string }> {
    const store = this.loadStore();
    const record = store.emailVerifyTokens.find((t) => t.token === token);
    if (!record || new Date(record.expiresAt).getTime() < Date.now()) {
      throw new BadRequestError('Verification token is invalid or expired.');
    }
    const profile = this.findProfile(store, record.userId);
    profile.emailVerified = true;
    profile.updatedAt = nowIso();
    store.emailVerifyTokens = store.emailVerifyTokens.filter((t) => t.token !== token);
    this.saveStore(store);
    return { ok: true, email: profile.email };
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<Profile> {
    const store = this.loadStore();
    const profile = this.findProfile(store, userId);
    profile.fullName = input.fullName.trim();
    if (input.persona) profile.persona = input.persona;
    profile.updatedAt = nowIso();

    for (const m of store.workspaceMembers) {
      if (m.userId === userId) m.fullName = profile.fullName;
    }
    for (const m of store.projectMembers) {
      if (m.userId === userId) m.fullName = profile.fullName;
    }
    this.saveStore(store);
    return toPublicProfile(profile);
  }

  // ---------------------------------------------------------------------------
  // Workspaces
  // ---------------------------------------------------------------------------

  async listWorkspaces(userId: string): Promise<Workspace[]> {
    const store = this.loadStore();
    const memberWsIds = new Set(
      store.workspaceMembers.filter((m) => m.userId === userId).map((m) => m.workspaceId)
    );
    return store.workspaces.filter((w) => memberWsIds.has(w.id));
  }

  async createWorkspace(userId: string, name: string): Promise<Workspace> {
    const store = this.loadStore();
    const profile = this.findProfile(store, userId);
    const now = nowIso();
    const ws: Workspace = {
      id: crypto.randomUUID(),
      name: name.trim(),
      slug: slugify(name),
      ownerId: userId,
      createdAt: now,
    };
    store.workspaces.push(ws);
    store.workspaceMembers.push({
      id: crypto.randomUUID(),
      workspaceId: ws.id,
      userId,
      email: profile.email,
      fullName: profile.fullName,
      role: 'owner',
      createdAt: now,
    });
    this.saveStore(store);
    return ws;
  }

  async listWorkspaceMembers(
    userId: string,
    workspaceId: string
  ): Promise<{ members: WorkspaceMember[]; invitations: WorkspaceInvitation[] }> {
    const store = this.loadStore();
    const membership = store.workspaceMembers.find(
      (m) => m.workspaceId === workspaceId && m.userId === userId
    );
    if (!membership) {
      throw new ForbiddenError('You are not a member of this workspace.');
    }
    return {
      members: store.workspaceMembers.filter((m) => m.workspaceId === workspaceId),
      invitations: store.workspaceInvitations.filter((i) => i.workspaceId === workspaceId),
    };
  }

  async inviteToWorkspace(
    userId: string,
    workspaceId: string,
    input: WorkspaceInviteInput
  ): Promise<{ invitation: WorkspaceInvitation; inviteUrl: string }> {
    const store = this.loadStore();
    const membership = store.workspaceMembers.find(
      (m) => m.workspaceId === workspaceId && m.userId === userId
    );
    if (!membership || !canManageWorkspace(membership.role)) {
      throw new ForbiddenError('Only workspace owners and admins can invite members.');
    }
    const token = crypto.randomBytes(20).toString('hex');
    const invitation: WorkspaceInvitation = {
      id: crypto.randomUUID(),
      workspaceId,
      email: input.email.trim().toLowerCase(),
      role: input.role,
      token,
      invitedBy: userId,
      status: 'pending',
      expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      createdAt: nowIso(),
    };
    store.workspaceInvitations.push(invitation);
    this.saveStore(store);
    return {
      invitation,
      inviteUrl: `${getAppUrl()}/register?email=${encodeURIComponent(invitation.email)}`,
    };
  }

  // ---------------------------------------------------------------------------
  // Projects
  // ---------------------------------------------------------------------------

  async listProjectsForUser(userId: string): Promise<ProjectSummary[]> {
    const store = this.loadStore();
    const memberships = store.projectMembers.filter((m) => m.userId === userId);
    const summaries: ProjectSummary[] = [];

    for (const m of memberships) {
      const project = store.projects.find((p) => p.id === m.projectId);
      if (!project) continue;
      const workspace = store.workspaces.find((w) => w.id === project.workspaceId);
      const tasks = store.tasks.filter((t) => t.projectId === project.id);
      const versions = store.analysisVersions.filter((v) => v.projectId === project.id);
      const brief = store.briefs.find((b) => b.projectId === project.id) ?? null;
      const openQuestions = store.questions.filter(
        (q) => q.projectId === project.id && q.status === 'published'
      ).length;
      const { progress, completedTasks, totalTasks } = computeTaskProgress(tasks);
      const lifecycleStatus = computeLifecycleStatus({
        versionsCount: versions.length,
        briefStatus: brief?.status ?? null,
        tasks,
      });
      const nextMilestoneDue =
        tasks
          .filter((t) => t.milestone && t.dueDate && t.status !== 'Completed')
          .map((t) => t.dueDate as string)
          .sort()[0] ?? null;

      summaries.push({
        id: project.id,
        workspaceId: project.workspaceId,
        workspaceName: workspace?.name ?? 'Workspace',
        name: project.name,
        clientName: project.clientName,
        clientEmail: project.clientEmail,
        description: project.description,
        demo: project.demo,
        role: m.role,
        lifecycleStatus,
        progress,
        completedTasks,
        totalTasks,
        openQuestions,
        briefStatus: brief?.status ?? null,
        briefVersion: brief?.version ?? null,
        nextMilestoneDue,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
      });
    }

    return summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async createProject(
    userId: string,
    input: CreateProjectInput
  ): Promise<{ project: Project }> {
    const store = this.loadStore();
    const profile = this.findProfile(store, userId);
    const wsMember = store.workspaceMembers.find(
      (m) => m.workspaceId === input.workspaceId && m.userId === userId
    );
    if (!wsMember || !canCreateWorkspaceProject(wsMember.role)) {
      throw new ForbiddenError('You do not have permission to create projects in this workspace.');
    }

    const now = nowIso();
    const project: Project = {
      id: crypto.randomUUID(),
      workspaceId: input.workspaceId,
      name: input.name.trim(),
      clientName: input.clientName.trim(),
      clientEmail: (input.clientEmail || '').trim().toLowerCase(),
      description: (input.description || '').trim(),
      createdBy: userId,
      demo: Boolean(input.demo),
      createdAt: now,
      updatedAt: now,
    };

    store.projects.push(project);
    store.projectMembers.push({
      id: crypto.randomUUID(),
      projectId: project.id,
      userId,
      email: profile.email,
      fullName: profile.fullName,
      role: wsMember.role === 'owner' ? 'owner' : 'developer',
      addedBy: userId,
      createdAt: now,
    });

    store.originalRequests.push({
      id: crypto.randomUUID(),
      projectId: project.id,
      text: input.originalRequestText.trim(),
      createdBy: userId,
      createdAt: now,
    });

    this.logActivity(
      store,
      project.id,
      profile,
      wsMember.role,
      'project_created',
      `Created project "${project.name}".`,
      true
    );

    this.saveStore(store);
    return { project };
  }

  async getProjectForUser(
    userId: string,
    projectId: string
  ): Promise<ProjectForUserResult> {
    const store = this.loadStore();
    const { project, role } = this.requireProjectAccess(store, userId, projectId);
    const devView = this.buildDeveloperProjectView(store, project, role);

    if (isStaffRole(role)) {
      return { access: 'developer', data: devView };
    }
    return { access: 'client', data: redactProjectForClient(devView) };
  }

  async listAllTasksForUser(userId: string): Promise<TaskWithProject[]> {
    const store = this.loadStore();
    const projectIds = new Set(
      store.projectMembers.filter((m) => m.userId === userId).map((m) => m.projectId)
    );
    const projectMap = new Map(store.projects.map((p) => [p.id, p.name]));
    return store.tasks
      .filter((t) => projectIds.has(t.projectId))
      .map((t) => ({ ...t, projectName: projectMap.get(t.projectId) ?? 'Project' }))
      .sort((a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'));
  }

  async listAllActivityForUser(userId: string): Promise<ActivityWithProject[]> {
    const store = this.loadStore();
    const roleByProject = new Map(
      store.projectMembers
        .filter((m) => m.userId === userId)
        .map((m) => [m.projectId, m.role])
    );
    const projectMap = new Map(store.projects.map((p) => [p.id, p.name]));
    return store.activity
      .filter((a) => {
        const role = roleByProject.get(a.projectId);
        if (!role) return false;
        return isStaffRole(role) ? true : a.visibleToClient;
      })
      .map((a) => ({ ...a, projectName: projectMap.get(a.projectId) ?? 'Project' }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  // ---------------------------------------------------------------------------
  // Analysis
  // ---------------------------------------------------------------------------

  async analyzeProject(userId: string, projectId: string): Promise<AnalysisVersion> {
    const store = this.loadStore();
    const { project, role, profile } = this.requireProjectAccess(store, userId, projectId);
    if (!canEditProject(role)) {
      throw new ForbiddenError('Only project editors can run analysis.');
    }

    const originalRequest = store.originalRequests.find((r) => r.projectId === projectId);
    if (!originalRequest) {
      throw new BadRequestError('Project does not have an original request.');
    }

    const answeredQuestions = store.questions.filter(
      (q) => q.projectId === projectId && q.status === 'answered' && q.answer
    );

    const segments: SourceSegment[] = [
      {
        sourceType: 'original_request',
        sourceId: originalRequest.id,
        text: originalRequest.text,
      },
      ...answeredQuestions.map((q) => ({
        sourceType: 'client_response' as const,
        sourceId: q.id,
        text: q.answer as string,
      })),
    ];

    const aiOut = await getAIProvider().analyze({
      originalRequestText: originalRequest.text,
      clientAnswers: answeredQuestions.map((q) => ({
        question: q.text,
        answer: q.answer as string,
      })),
    });

    const verified = verifyAndMergeAnalysis({
      segments,
      aiResult: aiOut.result,
      mode: aiOut.mode,
      provider: aiOut.provider,
    });

    const existingVersions = store.analysisVersions
      .filter((v) => v.projectId === projectId)
      .sort((a, b) => a.version - b.version);
    const previous = existingVersions[existingVersions.length - 1] ?? null;
    const nextVersionNumber = previous ? previous.version + 1 : 1;

    const changes = previous
      ? computeAnalysisDiff(previous, verified)
      : ['Initial baseline analysis from original client request.'];

    const now = nowIso();
    const analysisVersion: AnalysisVersion = {
      id: crypto.randomUUID(),
      projectId,
      version: nextVersionNumber,
      mode: verified.mode,
      provider: verified.provider,
      answersUsedCount: answeredQuestions.length,
      confirmed: verified.confirmed,
      unverified: verified.unverified,
      unclear: verified.unclear,
      missing: verified.missing,
      modules: verified.modules,
      developerRecommendations: verified.developerRecommendations,
      changes,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: now,
    };

    store.analysisVersions.push(analysisVersion);

    // Seed draft questions on initial analysis (or add new unique ones on re-analysis)
    const existingQuestionTexts = new Set(
      store.questions
        .filter((q) => q.projectId === projectId)
        .map((q) => q.text.trim().toLowerCase())
    );
    for (const sq of verified.suggestedQuestions) {
      if (existingQuestionTexts.has(sq.text.trim().toLowerCase())) continue;
      store.questions.push({
        id: crypto.randomUUID(),
        projectId,
        analysisVersionId: analysisVersion.id,
        text: sq.text,
        priority: sq.priority,
        category: sq.category,
        requirementRef: sq.requirementRef,
        status: 'draft',
        answer: null,
        answeredBy: null,
        answeredByName: null,
        answeredAt: null,
        createdAt: now,
      });
      existingQuestionTexts.add(sq.text.trim().toLowerCase());
    }

    // Create initial brief if none exists
    if (!store.briefs.some((b) => b.projectId === projectId)) {
      store.briefs.push({
        id: crypto.randomUUID(),
        projectId,
        version: 1,
        status: 'draft',
        content: buildBriefFromAnalysis(project.description, verified),
        publishedForApprovalAt: null,
        publishedBy: null,
        lockedAt: null,
        history: [],
        createdAt: now,
        updatedAt: now,
      });
    }

    project.updatedAt = now;
    this.logActivity(
      store,
      projectId,
      profile,
      role,
      'analysis_completed',
      `Ran requirement analysis v${analysisVersion.version} (${analysisVersion.confirmed.length} confirmed, ${analysisVersion.unclear.length} unclear).`,
      true
    );

    this.saveStore(store);
    return analysisVersion;
  }

  async markAnalysisReviewed(
    userId: string,
    projectId: string,
    versionId: string
  ): Promise<AnalysisVersion> {
    const store = this.loadStore();
    const { role, profile } = this.requireProjectAccess(store, userId, projectId);
    if (!canEditProject(role)) {
      throw new ForbiddenError('Only project editors can review analyses.');
    }
    const version = store.analysisVersions.find(
      (v) => v.projectId === projectId && v.id === versionId
    );
    if (!version) throw new NotFoundError('Analysis version not found.');
    version.reviewedBy = profile.id;
    version.reviewedAt = nowIso();
    this.saveStore(store);
    return version;
  }

  // ---------------------------------------------------------------------------
  // Questions & Answers
  // ---------------------------------------------------------------------------

  async createQuestion(
    userId: string,
    projectId: string,
    input: CreateQuestionInput
  ): Promise<Question> {
    const store = this.loadStore();
    const { project, role, profile } = this.requireProjectAccess(store, userId, projectId);
    if (!canEditProject(role)) {
      throw new ForbiddenError('Only project editors can create questions.');
    }
    const now = nowIso();
    const question: Question = {
      id: crypto.randomUUID(),
      projectId,
      analysisVersionId: null,
      text: input.text.trim(),
      priority: input.priority ?? 'medium',
      category: input.category ?? 'Clarification',
      requirementRef: input.requirementRef ?? null,
      status: input.publishImmediately ? 'published' : 'draft',
      answer: null,
      answeredBy: null,
      answeredByName: null,
      answeredAt: null,
      createdAt: now,
    };
    store.questions.push(question);
    project.updatedAt = now;
    this.logActivity(
      store,
      projectId,
      profile,
      role,
      'question_created',
      `Added clarification question (${question.status}).`,
      Boolean(input.publishImmediately)
    );
    this.saveStore(store);
    return question;
  }

  async publishQuestions(
    userId: string,
    projectId: string,
    questionIds?: string[]
  ): Promise<{ publishedCount: number }> {
    const store = this.loadStore();
    const { project, role, profile } = this.requireProjectAccess(store, userId, projectId);
    if (!canEditProject(role)) {
      throw new ForbiddenError('Only project editors can publish questions.');
    }

    const idSet = questionIds && questionIds.length > 0 ? new Set(questionIds) : null;
    let publishedCount = 0;

    for (const q of store.questions) {
      if (q.projectId !== projectId || q.status !== 'draft') continue;
      if (idSet && !idSet.has(q.id)) continue;
      q.status = 'published';
      publishedCount += 1;
    }

    if (publishedCount > 0) {
      project.updatedAt = nowIso();
      this.logActivity(
        store,
        projectId,
        profile,
        role,
        'questions_published',
        `Published ${publishedCount} clarification question(s) to the client portal.`,
        true
      );
      this.saveStore(store);
    }

    return { publishedCount };
  }

  async submitClientAnswer(
    userId: string,
    projectId: string,
    input: SubmitAnswerInput
  ): Promise<Question> {
    const store = this.loadStore();
    const { project, role, profile } = this.requireProjectAccess(store, userId, projectId);
    const question = store.questions.find(
      (q) => q.projectId === projectId && q.id === input.questionId
    );
    if (!question) throw new NotFoundError('Question not found.');
    if (question.status === 'draft') {
      throw new ForbiddenError('Draft questions cannot be answered yet.');
    }

    const now = nowIso();
    const isStaffRecording = role !== 'client' && input.source && input.source !== 'portal';
    const resolvedSource = role === 'client' ? 'portal' : input.source || 'portal';

    question.status = 'answered';
    question.answer = input.answer.trim();
    question.answerSource = resolvedSource;
    question.answeredBy = profile.id;
    question.answeredByName = profile.fullName;
    question.recordedBy = isStaffRecording ? profile.id : null;
    question.recordedByName = isStaffRecording ? profile.fullName : null;
    question.answeredAt = now;
    project.updatedAt = now;

    const sourceLabel =
      resolvedSource === 'portal'
        ? 'via Client Portal'
        : `recorded from ${resolvedSource.charAt(0).toUpperCase() + resolvedSource.slice(1)}`;

    this.logActivity(
      store,
      projectId,
      profile,
      role,
      'question_answered',
      `${profile.fullName} answered "${question.text.slice(0, 60)}" (${sourceLabel})`,
      true
    );

    this.saveStore(store);
    return question;
  }

  // ---------------------------------------------------------------------------
  // Messages
  // ---------------------------------------------------------------------------

  async postMessage(
    userId: string,
    projectId: string,
    input: CreateMessageInput
  ): Promise<ClarificationMessage> {
    const store = this.loadStore();
    const { project, role, profile } = this.requireProjectAccess(store, userId, projectId);
    const isInternal = Boolean(input.isInternalNote) && isStaffRole(role);

    const msg: ClarificationMessage = {
      id: crypto.randomUUID(),
      projectId,
      senderId: profile.id,
      senderName: profile.fullName,
      senderRole: role,
      body: input.body.trim(),
      questionId: input.questionId ?? null,
      requirementRef: input.requirementRef ?? null,
      attachmentResourceId: input.attachmentResourceId ?? null,
      isInternalNote: isInternal,
      createdAt: nowIso(),
    };
    store.messages.push(msg);
    project.updatedAt = msg.createdAt;
    this.logActivity(
      store,
      projectId,
      profile,
      role,
      isInternal ? 'internal_note_added' : 'message_posted',
      isInternal
        ? `${profile.fullName} posted an internal team note.`
        : `${profile.fullName} posted a message.`,
      !isInternal
    );
    this.saveStore(store);
    return msg;
  }

  // ---------------------------------------------------------------------------
  // Brief
  // ---------------------------------------------------------------------------

  async updateBrief(
    userId: string,
    projectId: string,
    input: UpdateBriefInput
  ): Promise<ProjectBrief> {
    const store = this.loadStore();
    const { project, role, profile } = this.requireProjectAccess(store, userId, projectId);
    if (!canEditProject(role)) {
      throw new ForbiddenError('Only project editors can update the brief.');
    }

    const now = nowIso();
    let brief = store.briefs.find((b) => b.projectId === projectId) ?? null;

    if (!brief) {
      brief = {
        id: crypto.randomUUID(),
        projectId,
        version: 1,
        status: input.publishForApproval ? 'pending_approval' : 'draft',
        content: input.content,
        publishedForApprovalAt: input.publishForApproval ? now : null,
        publishedBy: input.publishForApproval ? profile.id : null,
        lockedAt: null,
        history: [],
        createdAt: now,
        updatedAt: now,
      };
      store.briefs.push(brief);
    } else if (brief.status === 'approved') {
      const priorApprovals = store.approvals.filter(
        (a) => a.projectId === projectId && a.briefVersion === brief!.version
      );
      brief.history.push({
        version: brief.version,
        status: brief.status,
        content: brief.content,
        approvals: priorApprovals,
        createdAt: brief.updatedAt,
      });
      brief.version += 1;
      brief.content = input.content;
      brief.status = input.publishForApproval ? 'pending_approval' : 'draft';
      brief.publishedForApprovalAt = input.publishForApproval ? now : null;
      brief.publishedBy = input.publishForApproval ? profile.id : null;
      brief.lockedAt = null;
      brief.updatedAt = now;
    } else {
      brief.content = input.content;
      if (input.publishForApproval) {
        brief.status = 'pending_approval';
        brief.publishedForApprovalAt = now;
        brief.publishedBy = profile.id;
      }
      brief.updatedAt = now;
    }

    project.updatedAt = now;
    this.logActivity(
      store,
      projectId,
      profile,
      role,
      input.publishForApproval ? 'brief_published' : 'brief_updated',
      input.publishForApproval
        ? `Published Brief v${brief.version} for approval.`
        : `Updated Brief v${brief.version}.`,
      Boolean(input.publishForApproval)
    );
    this.saveStore(store);
    return brief;
  }

  async approveBrief(
    userId: string,
    projectId: string,
    input: BriefApprovalInput
  ): Promise<{ brief: ProjectBrief; approval: BriefApproval }> {
    const store = this.loadStore();
    const { project, role, profile } = this.requireProjectAccess(store, userId, projectId);
    const brief = store.briefs.find((b) => b.projectId === projectId);
    if (!brief) throw new NotFoundError('Project brief not found.');
    if (brief.status === 'approved') {
      throw new BadRequestError('This brief version is already approved and locked.');
    }

    const party: 'developer' | 'client' = role === 'client' ? 'client' : 'developer';
    const now = nowIso();
    const approval: BriefApproval = {
      id: crypto.randomUUID(),
      projectId,
      briefId: brief.id,
      briefVersion: brief.version,
      party,
      userId: profile.id,
      userName: profile.fullName,
      decision: input.decision,
      comment: (input.comment || '').trim(),
      createdAt: now,
    };
    store.approvals.push(approval);

    const projectApprovals = store.approvals.filter((a) => a.projectId === projectId);
    const latest = getLatestVersionApprovals(projectApprovals, brief.version);

    if (input.decision === 'changes_requested') {
      brief.status = 'changes_requested';
    } else if (
      latest.developer?.decision === 'approved' &&
      latest.client?.decision === 'approved'
    ) {
      brief.status = 'approved';
      brief.lockedAt = now;
    } else {
      brief.status = 'pending_approval';
    }
    brief.updatedAt = now;
    project.updatedAt = now;

    this.logActivity(
      store,
      projectId,
      profile,
      role,
      input.decision === 'approved' ? 'brief_approved' : 'brief_changes_requested',
      `${profile.fullName} (${party}) ${input.decision === 'approved' ? 'approved' : 'requested changes on'} Brief v${brief.version}.`,
      true
    );

    this.saveStore(store);
    return { brief, approval };
  }

  // ---------------------------------------------------------------------------
  // Tasks
  // ---------------------------------------------------------------------------

  async createTask(
    userId: string,
    projectId: string,
    input: CreateTaskInput
  ): Promise<TaskItem> {
    const store = this.loadStore();
    const { project, role, profile } = this.requireProjectAccess(store, userId, projectId);
    if (!canManageDelivery(role)) {
      throw new ForbiddenError('Only delivery team members can create tasks.');
    }
    const assignee = input.assigneeId
      ? store.projectMembers.find(
          (m) => m.projectId === projectId && m.userId === input.assigneeId
        )
      : null;
    const now = nowIso();
    const task: TaskItem = {
      id: crypto.randomUUID(),
      projectId,
      title: input.title.trim(),
      description: (input.description || '').trim(),
      priority: input.priority ?? 'Medium',
      status: 'Not Started',
      assigneeId: assignee?.userId ?? null,
      assigneeName: assignee?.fullName ?? null,
      dueDate: input.dueDate ? input.dueDate : null,
      milestone: Boolean(input.milestone),
      createdBy: profile.id,
      createdAt: now,
      updatedAt: now,
    };
    store.tasks.push(task);
    project.updatedAt = now;
    this.logActivity(
      store,
      projectId,
      profile,
      role,
      'task_created',
      `Added ${task.milestone ? 'milestone' : 'task'} "${task.title}".`,
      true
    );
    this.saveStore(store);
    return task;
  }

  async updateTask(
    userId: string,
    projectId: string,
    taskId: string,
    input: UpdateTaskInput
  ): Promise<TaskItem> {
    const store = this.loadStore();
    const { project, role, profile } = this.requireProjectAccess(store, userId, projectId);
    if (!canManageDelivery(role)) {
      throw new ForbiddenError('Only delivery team members can update tasks.');
    }
    const task = store.tasks.find((t) => t.projectId === projectId && t.id === taskId);
    if (!task) throw new NotFoundError('Task not found.');

    if (input.title !== undefined) task.title = input.title.trim();
    if (input.description !== undefined) task.description = input.description.trim();
    if (input.priority !== undefined) task.priority = input.priority;
    if (input.status !== undefined) task.status = input.status;
    if (input.milestone !== undefined) task.milestone = input.milestone;
    if (input.dueDate !== undefined) task.dueDate = input.dueDate ? input.dueDate : null;
    if (input.assigneeId !== undefined) {
      const assignee = input.assigneeId
        ? store.projectMembers.find(
            (m) => m.projectId === projectId && m.userId === input.assigneeId
          )
        : null;
      task.assigneeId = assignee?.userId ?? null;
      task.assigneeName = assignee?.fullName ?? null;
    }

    task.updatedAt = nowIso();
    project.updatedAt = task.updatedAt;
    this.logActivity(
      store,
      projectId,
      profile,
      role,
      'task_updated',
      `Updated "${task.title}" → ${task.status}.`,
      true
    );
    this.saveStore(store);
    return task;
  }

  async deleteTask(userId: string, projectId: string, taskId: string): Promise<void> {
    const store = this.loadStore();
    const { role } = this.requireProjectAccess(store, userId, projectId);
    if (!canManageDelivery(role)) {
      throw new ForbiddenError('Only delivery team members can delete tasks.');
    }
    store.tasks = store.tasks.filter(
      (t) => !(t.projectId === projectId && t.id === taskId)
    );
    this.saveStore(store);
  }

  // ---------------------------------------------------------------------------
  // Files
  // ---------------------------------------------------------------------------

  async uploadFile(
    userId: string,
    projectId: string,
    input: UploadFileInput
  ): Promise<ResourceFile> {
    const store = this.loadStore();
    const { project, role, profile } = this.requireProjectAccess(store, userId, projectId);

    const fileId = crypto.randomUUID();
    const safeName = path.basename(input.fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${projectId}/${fileId}-${safeName}`;
    const fullPath = path.join(getFilesDir(), storagePath);

    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, input.buffer);

    const sharedWithClient =
      role === 'client' ? true : Boolean(input.sharedWithClient);

    const resource: ResourceFile = {
      id: fileId,
      projectId,
      uploadedBy: profile.id,
      uploadedByName: profile.fullName,
      fileName: input.fileName,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      category: input.category || 'Brief / Specs',
      storagePath,
      sharedWithClient,
      createdAt: nowIso(),
    };
    store.files.push(resource);
    project.updatedAt = resource.createdAt;
    this.logActivity(
      store,
      projectId,
      profile,
      role,
      'file_uploaded',
      `Uploaded file "${resource.fileName}"${sharedWithClient ? '' : ' (internal only)'}.`,
      sharedWithClient
    );
    this.saveStore(store);
    return resource;
  }

  async getFileDownload(
    userId: string,
    projectId: string,
    fileId: string
  ): Promise<FileDownloadResult> {
    const store = this.loadStore();
    const { role } = this.requireProjectAccess(store, userId, projectId);
    const file = store.files.find((f) => f.projectId === projectId && f.id === fileId);
    if (!file) throw new NotFoundError('File not found.');

    if (role === 'client' && !file.sharedWithClient) {
      throw new ForbiddenError('This file is internal and not shared with clients.');
    }

    const fullPath = path.join(getFilesDir(), file.storagePath);
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundError('Stored file payload not found.');
    }

    return {
      kind: 'buffer',
      fileName: file.fileName,
      mimeType: file.mimeType,
      buffer: fs.readFileSync(fullPath),
    };
  }

  async toggleFileShare(
    userId: string,
    projectId: string,
    fileId: string,
    sharedWithClient: boolean
  ): Promise<ResourceFile> {
    const store = this.loadStore();
    const { role } = this.requireProjectAccess(store, userId, projectId);
    if (!canManageDelivery(role)) {
      throw new ForbiddenError('Only delivery team members can change file sharing.');
    }
    const file = store.files.find((f) => f.projectId === projectId && f.id === fileId);
    if (!file) throw new NotFoundError('File not found.');
    file.sharedWithClient = sharedWithClient;
    this.saveStore(store);
    return file;
  }

  async deleteFile(userId: string, projectId: string, fileId: string): Promise<void> {
    const store = this.loadStore();
    const { role } = this.requireProjectAccess(store, userId, projectId);
    if (!canManageDelivery(role)) {
      throw new ForbiddenError('Only delivery team members can delete files.');
    }
    const file = store.files.find((f) => f.projectId === projectId && f.id === fileId);
    if (file) {
      const fullPath = path.join(getFilesDir(), file.storagePath);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
      store.files = store.files.filter((f) => f.id !== fileId);
      this.saveStore(store);
    }
  }

  // ---------------------------------------------------------------------------
  // Members & Invitations
  // ---------------------------------------------------------------------------

  async assignProjectMember(
    userId: string,
    projectId: string,
    input: AssignProjectMemberInput
  ): Promise<ProjectMember[]> {
    const store = this.loadStore();
    const { role, profile } = this.requireProjectAccess(store, userId, projectId);
    if (!canEditProject(role)) {
      throw new ForbiddenError('Only project editors can assign members.');
    }
    const target = this.findProfile(store, input.userId);
    const existing = store.projectMembers.find(
      (m) => m.projectId === projectId && m.userId === target.id
    );
    if (existing) {
      existing.role = input.role;
    } else {
      store.projectMembers.push({
        id: crypto.randomUUID(),
        projectId,
        userId: target.id,
        email: target.email,
        fullName: target.fullName,
        role: input.role,
        addedBy: profile.id,
        createdAt: nowIso(),
      });
    }
    this.saveStore(store);
    return store.projectMembers.filter((m) => m.projectId === projectId);
  }

  async createProjectInvitation(
    userId: string,
    projectId: string,
    input: ProjectInviteInput
  ): Promise<{ invitation: ProjectInvitation; inviteUrl: string; emailed: boolean }> {
    const store = this.loadStore();
    const { role, profile } = this.requireProjectAccess(store, userId, projectId);
    if (!canEditProject(role)) {
      throw new ForbiddenError('Only project editors can invite people.');
    }

    const token = crypto.randomBytes(24).toString('hex');
    const days = input.expiresInDays ?? 7;
    const invitation: ProjectInvitation = {
      id: crypto.randomUUID(),
      projectId,
      email: input.email.trim().toLowerCase(),
      role: input.role,
      token,
      invitedBy: profile.id,
      status: 'pending',
      expiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
      createdAt: nowIso(),
    };
    store.projectInvitations.push(invitation);
    this.logActivity(
      store,
      projectId,
      profile,
      role,
      'invitation_created',
      `Invited ${invitation.email} as ${invitation.role}.`,
      false
    );
    this.saveStore(store);

    return {
      invitation,
      inviteUrl: `${getAppUrl()}/invite/${token}`,
      emailed: false,
    };
  }

  async revokeProjectInvitation(
    userId: string,
    projectId: string,
    invitationId: string
  ): Promise<void> {
    const store = this.loadStore();
    const { role } = this.requireProjectAccess(store, userId, projectId);
    if (!canEditProject(role)) {
      throw new ForbiddenError('Only project editors can revoke invitations.');
    }
    const inv = store.projectInvitations.find(
      (i) => i.projectId === projectId && i.id === invitationId
    );
    if (!inv) throw new NotFoundError('Invitation not found.');
    inv.status = 'revoked';
    this.saveStore(store);
  }

  async previewProjectInvitation(token: string): Promise<InvitationPreview> {
    const store = this.loadStore();
    const inv = store.projectInvitations.find((i) => i.token === token);
    if (!inv) throw new NotFoundError('Invitation not found.');
    const project = store.projects.find((p) => p.id === inv.projectId);
    if (!project) throw new NotFoundError('Project not found.');
    const inviter = store.profiles.find((p) => p.id === inv.invitedBy);
    const expired =
      inv.status === 'pending' && new Date(inv.expiresAt).getTime() < Date.now();
    return {
      id: inv.id,
      projectId: project.id,
      projectName: project.name,
      inviterName: inviter?.fullName ?? 'Team member',
      email: inv.email,
      role: inv.role,
      status: expired ? 'expired' : inv.status,
      expiresAt: inv.expiresAt,
    };
  }

  async acceptProjectInvitation(
    userId: string,
    token: string
  ): Promise<{ projectId: string; role: ProjectRole }> {
    const store = this.loadStore();
    const profile = this.findProfile(store, userId);
    const inv = store.projectInvitations.find((i) => i.token === token);
    if (!inv) throw new NotFoundError('Invitation not found.');
    if (inv.status === 'revoked') {
      throw new BadRequestError('This invitation has been revoked.');
    }
    if (new Date(inv.expiresAt).getTime() < Date.now()) {
      inv.status = 'expired';
      this.saveStore(store);
      throw new BadRequestError('This invitation has expired.');
    }
    if (inv.email.toLowerCase() !== profile.email.toLowerCase()) {
      throw new ForbiddenError(`This invitation is bound to ${inv.email}.`);
    }

    if (
      !store.projectMembers.some(
        (m) => m.projectId === inv.projectId && m.userId === profile.id
      )
    ) {
      store.projectMembers.push({
        id: crypto.randomUUID(),
        projectId: inv.projectId,
        userId: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        role: inv.role,
        addedBy: inv.invitedBy,
        createdAt: nowIso(),
      });
    }
    inv.status = 'accepted';
    this.logActivity(
      store,
      inv.projectId,
      profile,
      inv.role,
      'member_joined',
      `${profile.fullName} joined the project as ${inv.role}.`,
      true
    );
    this.saveStore(store);
    return { projectId: inv.projectId, role: inv.role };
  }
}
