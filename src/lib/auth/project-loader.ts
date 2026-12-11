import { notFound, redirect } from 'next/navigation';
import { ForbiddenError, NotFoundError } from '@/lib/auth/permissions';
import { requireServerSession } from '@/lib/auth/server-guard';
import { getRepository } from '@/lib/data';
import type { ClientProjectView, DeveloperProjectView } from '@/lib/types';

export async function loadDeveloperProject(projectId: string): Promise<{
  user: Awaited<ReturnType<typeof requireServerSession>>['user'];
  backendMode: 'supabase' | 'local_sandbox';
  aiMode: string;
  view: DeveloperProjectView;
  workspaces: Awaited<ReturnType<ReturnType<typeof getRepository>['listWorkspaces']>>;
}> {
  const session = await requireServerSession('developer');
  const repo = getRepository();
  try {
    const result = await repo.getProjectForUser(session.user.id, projectId);
    if (result.access === 'client') {
      redirect(`/portal/projects/${projectId}`);
    }
    const workspaces = await repo.listWorkspaces(session.user.id);
    return { ...session, view: result.data, workspaces };
  } catch (err) {
    if (err instanceof NotFoundError || err instanceof ForbiddenError) {
      notFound();
    }
    throw err;
  }
}

export async function loadClientProject(projectId: string): Promise<{
  user: Awaited<ReturnType<typeof requireServerSession>>['user'];
  backendMode: 'supabase' | 'local_sandbox';
  aiMode: string;
  view: ClientProjectView;
}> {
  const session = await requireServerSession('any');
  const repo = getRepository();
  try {
    const result = await repo.getProjectForUser(session.user.id, projectId);
    if (result.access === 'developer') {
      redirect(`/dashboard/projects/${projectId}`);
    }
    return { ...session, view: result.data };
  } catch (err) {
    if (err instanceof NotFoundError || err instanceof ForbiddenError) {
      notFound();
    }
    throw err;
  }
}
