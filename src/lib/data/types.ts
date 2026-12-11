import type {
  ActivityLog,
  AnalysisVersion,
  AnswerSource,
  BriefApproval,
  ClientProjectView,
  DeveloperProjectView,
  DocumentCategory,
  PriorityLevel,
  Profile,
  Project,
  ProjectBrief,
  ProjectBriefContent,
  ProjectInvitation,
  ProjectMember,
  ProjectRole,
  ProjectSummary,
  Question,
  ResourceFile,
  TaskItem,
  TaskPriority,
  TaskStatus,
  UserPersona,
  Workspace,
  WorkspaceInvitation,
  WorkspaceMember,
  WorkspaceRole,
} from '@/lib/types';

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  persona: UserPersona;
  workspaceName?: string;
  inviteToken?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ResetPasswordInput {
  token?: string;
  password: string;
}

export interface UpdateProfileInput {
  fullName: string;
  persona?: UserPersona;
}

export interface CreateProjectInput {
  workspaceId: string;
  name: string;
  clientName: string;
  clientEmail?: string;
  description?: string;
  originalRequestText: string;
  demo?: boolean;
}

export interface CreateQuestionInput {
  text: string;
  priority?: PriorityLevel;
  category?: string;
  requirementRef?: string | null;
  publishImmediately?: boolean;
}

export interface SubmitAnswerInput {
  questionId: string;
  answer: string;
  source?: AnswerSource;
}

export interface CreateMessageInput {
  body: string;
  questionId?: string | null;
  requirementRef?: string | null;
  attachmentResourceId?: string | null;
  isInternalNote?: boolean;
}

export interface UpdateBriefInput {
  content: ProjectBriefContent;
  publishForApproval?: boolean;
}

export interface BriefApprovalInput {
  decision: 'approved' | 'changes_requested';
  comment?: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: TaskPriority;
  assigneeId?: string | null;
  dueDate?: string | null;
  milestone?: boolean;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  assigneeId?: string | null;
  dueDate?: string | null;
  milestone?: boolean;
}

export interface ProjectInviteInput {
  email: string;
  role: ProjectRole;
  expiresInDays?: number;
}

export interface WorkspaceInviteInput {
  email: string;
  role: WorkspaceRole;
}

export interface AssignProjectMemberInput {
  userId: string;
  role: ProjectRole;
}

export interface UploadFileInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
  sharedWithClient: boolean;
  category?: DocumentCategory;
}

export type ProjectForUserResult =
  | { access: 'developer'; data: DeveloperProjectView }
  | { access: 'client'; data: ClientProjectView };

export type FileDownloadResult =
  | { kind: 'signed_url'; url: string }
  | { kind: 'buffer'; fileName: string; mimeType: string; buffer: Buffer };

export interface InvitationPreview {
  id: string;
  projectId: string;
  projectName: string;
  inviterName: string;
  email: string;
  role: ProjectRole;
  status: ProjectInvitation['status'];
  expiresAt: string;
}

export interface TaskWithProject extends TaskItem {
  projectName: string;
}

export interface ActivityWithProject extends ActivityLog {
  projectName: string;
}

export interface BriefReadyRepository {
  readonly backendMode: 'supabase' | 'local_sandbox';

  // Auth & Profile
  getSessionUser(): Promise<Profile | null>;
  register(input: RegisterInput): Promise<{ user: Profile; invitedProjectId: string | null }>;
  login(input: LoginInput): Promise<Profile>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<{ ok: boolean; resetUrl?: string; message: string }>;
  resetPassword(input: ResetPasswordInput): Promise<void>;
  verifyEmailToken(token: string): Promise<{ ok: boolean; email?: string }>;
  updateProfile(userId: string, input: UpdateProfileInput): Promise<Profile>;

  // Workspaces
  listWorkspaces(userId: string): Promise<Workspace[]>;
  createWorkspace(userId: string, name: string): Promise<Workspace>;
  listWorkspaceMembers(
    userId: string,
    workspaceId: string
  ): Promise<{ members: WorkspaceMember[]; invitations: WorkspaceInvitation[] }>;
  inviteToWorkspace(
    userId: string,
    workspaceId: string,
    input: WorkspaceInviteInput
  ): Promise<{ invitation: WorkspaceInvitation; inviteUrl: string }>;

  // Projects
  listProjectsForUser(userId: string): Promise<ProjectSummary[]>;
  createProject(
    userId: string,
    input: CreateProjectInput
  ): Promise<{ project: Project }>;
  getProjectForUser(userId: string, projectId: string): Promise<ProjectForUserResult>;
  listAllTasksForUser(userId: string): Promise<TaskWithProject[]>;
  listAllActivityForUser(userId: string): Promise<ActivityWithProject[]>;

  // Analysis
  analyzeProject(userId: string, projectId: string): Promise<AnalysisVersion>;
  markAnalysisReviewed(
    userId: string,
    projectId: string,
    versionId: string
  ): Promise<AnalysisVersion>;

  // Questions & Answers
  createQuestion(
    userId: string,
    projectId: string,
    input: CreateQuestionInput
  ): Promise<Question>;
  publishQuestions(
    userId: string,
    projectId: string,
    questionIds?: string[]
  ): Promise<{ publishedCount: number }>;
  submitClientAnswer(
    userId: string,
    projectId: string,
    input: SubmitAnswerInput
  ): Promise<Question>;

  // Messages
  postMessage(
    userId: string,
    projectId: string,
    input: CreateMessageInput
  ): Promise<typeof import('@/lib/types') extends never ? never : import('@/lib/types').ClarificationMessage>;

  // Brief
  updateBrief(
    userId: string,
    projectId: string,
    input: UpdateBriefInput
  ): Promise<ProjectBrief>;
  approveBrief(
    userId: string,
    projectId: string,
    input: BriefApprovalInput
  ): Promise<{ brief: ProjectBrief; approval: BriefApproval }>;

  // Tasks
  createTask(
    userId: string,
    projectId: string,
    input: CreateTaskInput
  ): Promise<TaskItem>;
  updateTask(
    userId: string,
    projectId: string,
    taskId: string,
    input: UpdateTaskInput
  ): Promise<TaskItem>;
  deleteTask(userId: string, projectId: string, taskId: string): Promise<void>;

  // Files
  uploadFile(
    userId: string,
    projectId: string,
    input: UploadFileInput
  ): Promise<ResourceFile>;
  getFileDownload(
    userId: string,
    projectId: string,
    fileId: string
  ): Promise<FileDownloadResult>;
  toggleFileShare(
    userId: string,
    projectId: string,
    fileId: string,
    sharedWithClient: boolean
  ): Promise<ResourceFile>;
  deleteFile(userId: string, projectId: string, fileId: string): Promise<void>;

  // Members & Invitations
  assignProjectMember(
    userId: string,
    projectId: string,
    input: AssignProjectMemberInput
  ): Promise<ProjectMember[]>;
  createProjectInvitation(
    userId: string,
    projectId: string,
    input: ProjectInviteInput
  ): Promise<{ invitation: ProjectInvitation; inviteUrl: string; emailed: boolean }>;
  revokeProjectInvitation(
    userId: string,
    projectId: string,
    invitationId: string
  ): Promise<void>;
  previewProjectInvitation(token: string): Promise<InvitationPreview>;
  acceptProjectInvitation(
    userId: string,
    token: string
  ): Promise<{ projectId: string; role: ProjectRole }>;
}
