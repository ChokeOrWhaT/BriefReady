import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';
import { ProjectInviteSchema } from '@/lib/validation';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await req.json();
    const input = ProjectInviteSchema.parse(body);
    const result = await getRepository().createProjectInvitation(user.id, id, input);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const invitationId = searchParams.get('invitationId');
    if (!invitationId) {
      return NextResponse.json({ error: 'invitationId is required.' }, { status: 400 });
    }
    await getRepository().revokeProjectInvitation(user.id, id, invitationId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
