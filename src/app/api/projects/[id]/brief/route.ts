import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';
import { UpdateBriefSchema } from '@/lib/validation';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await req.json();
    const input = UpdateBriefSchema.parse(body);
    const brief = await getRepository().updateBrief(user.id, id, input);
    return NextResponse.json({ brief });
  } catch (err) {
    return jsonError(err);
  }
}
