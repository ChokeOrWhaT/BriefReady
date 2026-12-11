export type UserPersona = 'individual_developer' | 'team_member' | 'client';

export type WorkspaceRole =
  | 'owner'
  | 'admin'
  | 'project_manager'
  | 'developer'
  | 'designer'
  | 'viewer';

export type ProjectRole = WorkspaceRole | 'client';

export type PriorityLevel = 'high' | 'medium' | 'low';

export type TaskPriority = 'High' | 'Medium' | 'Low';

export type TaskStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Under Review'
  | 'Completed'
  | 'Blocked';

export type BriefStatus =
  | 'draft'
  | 'pending_approval'
  | 'changes_requested'
  | 'approved';

export type ProjectLifecycleStatus =
  | 'Draft'
  | 'Clarifying'
  | 'Awaiting approval'
  | 'Approved'
  | 'In delivery'
  | 'Completed';

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  persona: UserPersona;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  createdAt: string;
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  userId: string;
  email: string;
  fullName: string;
  role: WorkspaceRole;
  createdAt: string;
}

export interface WorkspaceInvitation {
  id: string;
  workspaceId: string;
  email: string;
  role: WorkspaceRole;
  token: string;
  invitedBy: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expiresAt: string;
  createdAt: string;
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  clientName: string;
  clientEmail: string;
  description: string;
  createdBy: string;
  demo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  email: string;
  fullName: string;
  role: ProjectRole;
  addedBy: string;
  createdAt: string;
}

export interface ProjectInvitation {
  id: string;
  projectId: string;
  email: string;
  role: ProjectRole;
  token: string;
  invitedBy: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expiresAt: string;
  createdAt: string;
}

export interface OriginalRequest {
  id: string;
  projectId: string;
  text: string;
  createdBy: string;
  createdAt: string;
}

export interface ConfirmedRequirement {
  id: string;
  requirement: string;
  quote: string;
  sourceType: 'original_request' | 'client_response';
  sourceId: string;
  category: string;
  explanation: string;
  verified: true;
}

export interface UnverifiedRequirement {
  id: string;
  requirement: string;
  quote: string;
  category: string;
  explanation: string;
  verified: false;
  note: string;
}

export interface UnclearRequirement {
  id: string;
  phrase: string;
  quote: string;
  sourceType: 'original_request' | 'client_response';
  sourceId: string;
  reason: string;
  detectedBy: 'ai' | 'local_scanner' | 'both';
}

export interface MissingDecision {
  id: string;
  label: string;
  question: string;
  priority: PriorityLevel;
}

export type AnswerSource = 'portal' | 'whatsapp' | 'email' | 'phone';

export type DocumentCategory =
  | 'Brief / Specs'
  | 'Design'
  | 'Assets'
  | 'Contract / Quote'
  | 'Reference'
  | 'Deliverables';

export interface RequirementModule {
  id: string;
  name: string;
  type: 'standard' | 'custom';
  subFeatures: string[];
  unresolvedDecisions: string[];
}

export interface AnalysisVersion {
  id: string;
  projectId: string;
  version: number;
  mode: string;
  provider: 'anthropic' | 'local_scanner';
  answersUsedCount: number;
  confirmed: ConfirmedRequirement[];
  unverified: UnverifiedRequirement[];
  unclear: UnclearRequirement[];
  missing: MissingDecision[];
  modules?: RequirementModule[];
  developerRecommendations: string[];
  changes: string[];
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface Question {
  id: string;
  projectId: string;
  analysisVersionId: string | null;
  text: string;
  priority: PriorityLevel;
  category: string;
  requirementRef: string | null;
  status: 'draft' | 'published' | 'answered';
  answer: string | null;
  answerSource?: AnswerSource | null;
  recordedBy?: string | null;
  recordedByName?: string | null;
  answeredBy: string | null;
  answeredByName: string | null;
  answeredAt: string | null;
  createdAt: string;
}

export interface ClarificationMessage {
  id: string;
  projectId: string;
  senderId: string;
  senderName: string;
  senderRole: ProjectRole;
  body: string;
  questionId: string | null;
  requirementRef: string | null;
  attachmentResourceId: string | null;
  isInternalNote: boolean;
  createdAt: string;
}

export interface ProjectBriefContent {
  overview: string;
  deliverables: string;
  features: string;
  designRequirements: string;
  constraints: string;
  timeline: string;
  contentResponsibility: string;
  definitionOfDone: string;
  openDecisions: string;
}

export interface BriefApproval {
  id: string;
  projectId: string;
  briefId: string;
  briefVersion: number;
  party: 'developer' | 'client';
  userId: string;
  userName: string;
  decision: 'approved' | 'changes_requested';
  comment: string;
  createdAt: string;
}

export interface ProjectBriefSnapshot {
  version: number;
  status: BriefStatus;
  content: ProjectBriefContent;
  approvals: BriefApproval[];
  createdAt: string;
}

export interface ProjectBrief {
  id: string;
  projectId: string;
  version: number;
  status: BriefStatus;
  content: ProjectBriefContent;
  publishedForApprovalAt: string | null;
  publishedBy: string | null;
  lockedAt: string | null;
  history: ProjectBriefSnapshot[];
  createdAt: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  projectId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  assigneeId: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  milestone: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  projectId: string;
  actorId: string;
  actorName: string;
  actorRole: ProjectRole | 'system';
  action: string;
  summary: string;
  visibleToClient: boolean;
  createdAt: string;
}

export interface ResourceFile {
  id: string;
  projectId: string;
  uploadedBy: string;
  uploadedByName: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category?: DocumentCategory;
  storagePath: string;
  sharedWithClient: boolean;
  createdAt: string;
}

/**
 * Redacted project projection returned to clients or rendered in client portal.
 * Notice: unverified items, developerRecommendations, draft questions, and
 * unshared files/internal notes are strictly omitted on the server.
 */
export interface ClientAnalysisView {
  id: string;
  version: number;
  mode: string;
  provider: 'anthropic' | 'local_scanner';
  confirmed: ConfirmedRequirement[];
  unclear: UnclearRequirement[];
  missing: MissingDecision[];
  changes: string[];
  createdAt: string;
}

export interface ProjectSummary {
  id: string;
  workspaceId: string;
  workspaceName: string;
  name: string;
  clientName: string;
  clientEmail: string;
  description: string;
  demo: boolean;
  role: ProjectRole;
  lifecycleStatus: ProjectLifecycleStatus;
  progress: number;
  completedTasks: number;
  totalTasks: number;
  openQuestions: number;
  briefStatus: BriefStatus | null;
  briefVersion: number | null;
  nextMilestoneDue: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeveloperProjectView {
  project: Project;
  workspace: Workspace;
  currentRole: ProjectRole;
  lifecycleStatus: ProjectLifecycleStatus;
  progress: number;
  completedTasks: number;
  totalTasks: number;
  openQuestions: number;
  originalRequest: OriginalRequest | null;
  versions: AnalysisVersion[];
  questions: Question[];
  messages: ClarificationMessage[];
  brief: ProjectBrief | null;
  approvals: BriefApproval[];
  tasks: TaskItem[];
  files: ResourceFile[];
  members: ProjectMember[];
  invitations: ProjectInvitation[];
  activity: ActivityLog[];
}

export interface ClientProjectView {
  project: Project;
  workspaceName: string;
  currentRole: 'client';
  lifecycleStatus: ProjectLifecycleStatus;
  progress: number;
  completedTasks: number;
  totalTasks: number;
  openQuestions: number;
  originalRequest: OriginalRequest | null;
  latestAnalysis: ClientAnalysisView | null;
  questions: Question[];
  messages: ClarificationMessage[];
  brief: ProjectBrief | null;
  approvals: BriefApproval[];
  tasks: TaskItem[];
  files: ResourceFile[];
  activity: ActivityLog[];
}
