import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const invitation = await getRepository().previewProjectInvitation(token);
    return NextResponse.json({ invitation });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const user = await requireUser();
    const { token } = await context.params;
    const result = await getRepository().acceptProjectInvitation(user.id, token);
    return NextResponse.json(result);
  } catch (err) {
    return jsonError(err);
  }
}
