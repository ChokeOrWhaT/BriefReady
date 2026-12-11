import { z } from 'zod';

export const MAX_REQUEST_LENGTH = 8000;
export const MAX_ANSWER_LENGTH = 2000;
export const MAX_BRIEF_FIELD_LENGTH = 4000;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_FILE_EXTENSIONS = [
  '.pdf',
  '.docx',
  '.xlsx',
  '.pptx',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
] as const;

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

export const UserPersonaSchema = z.enum([
  'individual_developer',
  'team_member',
  'client',
]);

export const WorkspaceRoleSchema = z.enum([
  'owner',
  'admin',
  'project_manager',
  'developer',
  'designer',
  'viewer',
]);

export const ProjectRoleSchema = z.enum([
  'owner',
  'admin',
  'project_manager',
  'developer',
  'designer',
  'viewer',
  'client',
]);

export const RegisterSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(200),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  persona: UserPersonaSchema,
  workspaceName: z.string().trim().max(120).optional(),
  inviteToken: z.string().trim().max(200).optional(),
});

export const LoginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const ForgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export const ResetPasswordSchema = z.object({
  token: z.string().trim().min(1).optional(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const UpdateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  persona: UserPersonaSchema.optional(),
});

export const CreateWorkspaceSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(120),
});

export const WorkspaceInviteSchema = z.object({
  email: z.string().trim().email('Valid email required').max(200),
  role: WorkspaceRoleSchema,
});

export const CreateProjectSchema = z.object({
  workspaceId: z.string().trim().min(1, 'Workspace is required'),
  name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(120),
  clientName: z.string().trim().min(2, 'Client name is required').max(120),
  clientEmail: z
    .string()
    .trim()
    .email('Client email looks invalid')
    .max(200)
    .or(z.literal(''))
    .optional(),
  description: z.string().trim().max(500).optional(),
  originalRequestText: z
    .string()
    .trim()
    .min(10, 'Please enter at least 10 characters of the client request')
    .max(MAX_REQUEST_LENGTH, `Request must be under ${MAX_REQUEST_LENGTH} characters`),
  demo: z.boolean().optional(),
});

export const AIAnalysisResponseSchema = z.object({
  confirmed: z
    .array(
      z.object({
        requirement: z.string().trim().min(1).max(500),
        quote: z.string().trim().min(1).max(1000),
        category: z.string().trim().min(1).max(80).default('General'),
        explanation: z.string().trim().max(500).default('Stated directly in source text.'),
      })
    )
    .default([]),
  unclear: z
    .array(
      z.object({
        phrase: z.string().trim().min(1).max(200),
        quote: z.string().trim().min(1).max(1000),
        reason: z.string().trim().min(1).max(500),
      })
    )
    .default([]),
  missing: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(120),
        question: z.string().trim().min(1).max(400),
        priority: z.enum(['high', 'medium', 'low']).default('medium'),
      })
    )
    .default([]),
  developerRecommendations: z.array(z.string().trim().min(1).max(500)).default([]),
});

export const CreateQuestionSchema = z.object({
  text: z.string().trim().min(5, 'Question is too short').max(500),
  priority: z.enum(['high', 'medium', 'low']).default('medium'),
  category: z.string().trim().max(80).default('Clarification'),
  requirementRef: z.string().trim().max(160).nullable().optional(),
  publishImmediately: z.boolean().optional(),
});

export const PublishQuestionsSchema = z.object({
  questionIds: z.array(z.string().trim().min(1)).optional(),
});

export const AnswerSourceSchema = z.enum(['portal', 'whatsapp', 'email', 'phone']);

export const DocumentCategorySchema = z.enum([
  'Brief / Specs',
  'Design',
  'Assets',
  'Contract / Quote',
  'Reference',
  'Deliverables',
]);

export const SubmitAnswerSchema = z.object({
  questionId: z.string().trim().min(1, 'Question ID is required'),
  answer: z
    .string()
    .trim()
    .min(1, 'Answer is required')
    .max(MAX_ANSWER_LENGTH, `Answer must be under ${MAX_ANSWER_LENGTH} characters`),
  source: AnswerSourceSchema.optional(),
});

export const CreateMessageSchema = z.object({
  body: z.string().trim().min(1, 'Message cannot be empty').max(3000),
  questionId: z.string().trim().nullable().optional(),
  requirementRef: z.string().trim().max(160).nullable().optional(),
  attachmentResourceId: z.string().trim().nullable().optional(),
  isInternalNote: z.boolean().optional(),
});

export const BriefContentSchema = z.object({
  overview: z.string().trim().max(MAX_BRIEF_FIELD_LENGTH),
  deliverables: z.string().trim().max(MAX_BRIEF_FIELD_LENGTH),
  features: z.string().trim().max(MAX_BRIEF_FIELD_LENGTH),
  designRequirements: z.string().trim().max(MAX_BRIEF_FIELD_LENGTH),
  constraints: z.string().trim().max(MAX_BRIEF_FIELD_LENGTH),
  timeline: z.string().trim().max(MAX_BRIEF_FIELD_LENGTH),
  contentResponsibility: z.string().trim().max(MAX_BRIEF_FIELD_LENGTH),
  definitionOfDone: z.string().trim().max(MAX_BRIEF_FIELD_LENGTH),
  openDecisions: z.string().trim().max(MAX_BRIEF_FIELD_LENGTH),
});

export const UpdateBriefSchema = z.object({
  content: BriefContentSchema,
  publishForApproval: z.boolean().optional(),
});

export const BriefApprovalSchema = z.object({
  decision: z.enum(['approved', 'changes_requested']),
  comment: z.string().trim().max(1000).optional(),
});

export const CreateTaskSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required').max(160),
  description: z.string().trim().max(1500).optional(),
  priority: z.enum(['High', 'Medium', 'Low']).default('Medium'),
  assigneeId: z.string().trim().nullable().optional(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be YYYY-MM-DD')
    .nullable()
    .or(z.literal(''))
    .optional(),
  milestone: z.boolean().default(false),
});

export const UpdateTaskSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(1500).optional(),
  priority: z.enum(['High', 'Medium', 'Low']).optional(),
  status: z
    .enum(['Not Started', 'In Progress', 'Under Review', 'Completed', 'Blocked'])
    .optional(),
  assigneeId: z.string().trim().nullable().optional(),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .or(z.literal(''))
    .optional(),
  milestone: z.boolean().optional(),
});

export const ProjectInviteSchema = z.object({
  email: z.string().trim().email('Valid recipient email is required').max(200),
  role: ProjectRoleSchema.default('client'),
  expiresInDays: z.number().int().min(1).max(30).default(7),
});

export const AssignProjectMemberSchema = z.object({
  userId: z.string().trim().min(1),
  role: ProjectRoleSchema,
});
