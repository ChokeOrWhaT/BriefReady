-- BriefReady Row Level Security Policies
-- Enforces strict workspace vs. project isolation:
-- 1. Being a workspace member does NOT grant automatic access to every project.
-- 2. Clients only see projects where they are explicit project_members with role = 'client'.
-- 3. Internal items (unverified requirements, draft questions, internal notes, unshared files)
--    are inaccessible to clients at the database level.

CREATE OR REPLACE FUNCTION public.is_workspace_member(ws_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_members
    WHERE workspace_id = ws_id AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_workspace_admin(ws_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_members
    WHERE workspace_id = ws_id AND user_id = auth.uid() AND role IN ('owner', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.get_project_role(p_id UUID)
RETURNS TEXT LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.project_members
  WHERE project_id = p_id AND user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_project_member(p_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.get_project_role(p_id) IS NOT NULL;
$$;

CREATE OR REPLACE FUNCTION public.is_project_staff(p_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.get_project_role(p_id) IN ('owner', 'admin', 'project_manager', 'developer', 'designer');
$$;

CREATE OR REPLACE FUNCTION public.is_project_editor(p_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.get_project_role(p_id) IN ('owner', 'admin', 'project_manager', 'developer');
$$;

-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.original_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analysis_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_brief_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clarification_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "profiles_select_self_or_coworker" ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.project_members pm1
      JOIN public.project_members pm2 ON pm1.project_id = pm2.project_id
      WHERE pm1.user_id = auth.uid() AND pm2.user_id = profiles.id
    )
    OR EXISTS (
      SELECT 1 FROM public.workspace_members wm1
      JOIN public.workspace_members wm2 ON wm1.workspace_id = wm2.workspace_id
      WHERE wm1.user_id = auth.uid() AND wm2.user_id = profiles.id
    )
  );

CREATE POLICY "profiles_update_self" ON public.profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_insert_self" ON public.profiles
  FOR INSERT WITH CHECK (id = auth.uid());

-- Workspaces
CREATE POLICY "workspaces_select_member" ON public.workspaces
  FOR SELECT USING (owner_id = auth.uid() OR public.is_workspace_member(id));

CREATE POLICY "workspaces_insert_owner" ON public.workspaces
  FOR INSERT WITH CHECK (owner_id = auth.uid());

CREATE POLICY "workspaces_update_admin" ON public.workspaces
  FOR UPDATE USING (public.is_workspace_admin(id));

-- Workspace Members & Invitations
CREATE POLICY "workspace_members_select" ON public.workspace_members
  FOR SELECT USING (public.is_workspace_member(workspace_id));

CREATE POLICY "workspace_members_manage" ON public.workspace_members
  FOR ALL USING (public.is_workspace_admin(workspace_id));

CREATE POLICY "workspace_invitations_manage" ON public.workspace_invitations
  FOR ALL USING (public.is_workspace_admin(workspace_id));

-- Projects: STRICT project_members check (workspace membership alone grants NO project read access)
CREATE POLICY "projects_select_assigned_member" ON public.projects
  FOR SELECT USING (public.is_project_member(id));

CREATE POLICY "projects_insert_workspace_member" ON public.projects
  FOR INSERT WITH CHECK (
    created_by = auth.uid()
    AND public.is_workspace_member(workspace_id)
  );

CREATE POLICY "projects_update_editor" ON public.projects
  FOR UPDATE USING (public.is_project_editor(id));

-- Project Members & Invitations
CREATE POLICY "project_members_select_member" ON public.project_members
  FOR SELECT USING (public.is_project_member(project_id));

CREATE POLICY "project_members_manage_editor" ON public.project_members
  FOR ALL USING (public.is_project_editor(project_id));

CREATE POLICY "project_invitations_manage_editor" ON public.project_invitations
  FOR ALL USING (public.is_project_editor(project_id));

-- Original Requests (Read-only for project members; insert once by editor)
CREATE POLICY "original_requests_select_member" ON public.original_requests
  FOR SELECT USING (public.is_project_member(project_id));

CREATE POLICY "original_requests_insert_editor" ON public.original_requests
  FOR INSERT WITH CHECK (created_by = auth.uid() AND public.is_project_editor(project_id));

-- Analysis Versions (Staff see all; clients do not query raw developer_recommendations directly)
CREATE POLICY "analysis_versions_select_member" ON public.analysis_versions
  FOR SELECT USING (public.is_project_member(project_id));

CREATE POLICY "analysis_versions_insert_editor" ON public.analysis_versions
  FOR INSERT WITH CHECK (public.is_project_editor(project_id));

CREATE POLICY "analysis_versions_update_editor" ON public.analysis_versions
  FOR UPDATE USING (public.is_project_editor(project_id));

-- Requirements (Clients never see 'unverified' internal rows)
CREATE POLICY "requirements_select_role_scoped" ON public.requirements
  FOR SELECT USING (
    public.is_project_staff(project_id)
    OR (public.get_project_role(project_id) = 'client' AND kind <> 'unverified')
  );

CREATE POLICY "requirements_insert_editor" ON public.requirements
  FOR INSERT WITH CHECK (public.is_project_editor(project_id));

-- Questions (Clients never see 'draft' questions)
CREATE POLICY "questions_select_role_scoped" ON public.questions
  FOR SELECT USING (
    public.is_project_staff(project_id)
    OR (public.get_project_role(project_id) = 'client' AND status <> 'draft')
  );

CREATE POLICY "questions_manage_editor" ON public.questions
  FOR ALL USING (public.is_project_editor(project_id));

-- Client Responses
CREATE POLICY "client_responses_select_member" ON public.client_responses
  FOR SELECT USING (public.is_project_member(project_id));

CREATE POLICY "client_responses_insert_authorized" ON public.client_responses
  FOR INSERT WITH CHECK (
    answered_by = auth.uid()
    AND public.get_project_role(project_id) IN ('client', 'owner', 'admin', 'project_manager', 'developer')
  );

-- Project Briefs & Versions & Approvals
CREATE POLICY "project_briefs_select_member" ON public.project_briefs
  FOR SELECT USING (public.is_project_member(project_id));

CREATE POLICY "project_briefs_manage_editor" ON public.project_briefs
  FOR ALL USING (public.is_project_editor(project_id));

CREATE POLICY "brief_versions_select_member" ON public.project_brief_versions
  FOR SELECT USING (public.is_project_member(project_id));

CREATE POLICY "brief_versions_insert_editor" ON public.project_brief_versions
  FOR INSERT WITH CHECK (public.is_project_editor(project_id));

CREATE POLICY "approvals_select_member" ON public.approvals
  FOR SELECT USING (public.is_project_member(project_id));

CREATE POLICY "approvals_insert_party" ON public.approvals
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND (
      (party = 'developer' AND public.is_project_editor(project_id))
      OR (party = 'client' AND public.get_project_role(project_id) = 'client')
    )
  );

-- Tasks
CREATE POLICY "tasks_select_member" ON public.tasks
  FOR SELECT USING (public.is_project_member(project_id));

CREATE POLICY "tasks_manage_staff" ON public.tasks
  FOR ALL USING (public.is_project_editor(project_id));

-- Resources & Permissions
CREATE POLICY "resources_select_scoped" ON public.resources
  FOR SELECT USING (
    public.is_project_staff(project_id)
    OR (
      public.get_project_role(project_id) = 'client'
      AND (
        shared_with_client = TRUE
        OR EXISTS (
          SELECT 1 FROM public.resource_permissions rp
          WHERE rp.resource_id = resources.id AND rp.user_id = auth.uid() AND rp.can_read = TRUE
        )
      )
    )
  );

CREATE POLICY "resources_insert_staff" ON public.resources
  FOR INSERT WITH CHECK (uploaded_by = auth.uid() AND public.is_project_staff(project_id));

CREATE POLICY "resources_manage_editor" ON public.resources
  FOR UPDATE USING (public.is_project_editor(project_id));

CREATE POLICY "resources_delete_editor" ON public.resources
  FOR DELETE USING (public.is_project_editor(project_id));

CREATE POLICY "resource_permissions_manage_editor" ON public.resource_permissions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.resources r
      WHERE r.id = resource_permissions.resource_id AND public.is_project_editor(r.project_id)
    )
  );

-- Clarification Messages (Clients cannot read internal notes)
CREATE POLICY "messages_select_scoped" ON public.clarification_messages
  FOR SELECT USING (
    public.is_project_staff(project_id)
    OR (public.get_project_role(project_id) = 'client' AND is_internal_note = FALSE)
  );

CREATE POLICY "messages_insert_scoped" ON public.clarification_messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND (
      public.is_project_staff(project_id)
      OR (public.get_project_role(project_id) = 'client' AND is_internal_note = FALSE)
    )
  );

-- Activity Logs
CREATE POLICY "activity_select_scoped" ON public.activity_logs
  FOR SELECT USING (
    public.is_project_staff(project_id)
    OR (public.get_project_role(project_id) = 'client' AND visible_to_client = TRUE)
  );

CREATE POLICY "activity_insert_member" ON public.activity_logs
  FOR INSERT WITH CHECK (public.is_project_member(project_id));
