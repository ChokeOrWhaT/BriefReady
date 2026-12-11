import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';
import { AssignProjectMemberSchema } from '@/lib/validation';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await req.json();
    const input = AssignProjectMemberSchema.parse(body);
    const members = await getRepository().assignProjectMember(user.id, id, input);
    return NextResponse.json({ members });
  } catch (err) {
    return jsonError(err);
  }
}
