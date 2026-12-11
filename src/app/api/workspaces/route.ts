import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';
import { CreateWorkspaceSchema } from '@/lib/validation';

export async function GET() {
  try {
    const user = await requireUser();
    const workspaces = await getRepository().listWorkspaces(user.id);
    return NextResponse.json({ workspaces });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const input = CreateWorkspaceSchema.parse(body);
    const workspace = await getRepository().createWorkspace(user.id, input.name);
    return NextResponse.json({ workspace }, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
