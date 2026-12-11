import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';
import { BriefApprovalSchema } from '@/lib/validation';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await req.json();
    const input = BriefApprovalSchema.parse(body);
    const result = await getRepository().approveBrief(user.id, id, input);
    return NextResponse.json(result);
  } catch (err) {
    return jsonError(err);
  }
}
