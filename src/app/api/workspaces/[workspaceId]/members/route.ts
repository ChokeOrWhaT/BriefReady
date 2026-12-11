import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';
import { WorkspaceInviteSchema } from '@/lib/validation';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const user = await requireUser();
    const { workspaceId } = await context.params;
    const data = await getRepository().listWorkspaceMembers(user.id, workspaceId);
    return NextResponse.json(data);
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ workspaceId: string }> }
) {
  try {
    const user = await requireUser();
    const { workspaceId } = await context.params;
    const body = await req.json();
    const input = WorkspaceInviteSchema.parse(body);
    const result = await getRepository().inviteToWorkspace(user.id, workspaceId, input);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
