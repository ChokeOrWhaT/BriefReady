import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';
import { CreateQuestionSchema } from '@/lib/validation';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await req.json();
    const input = CreateQuestionSchema.parse(body);
    const question = await getRepository().createQuestion(user.id, id, input);
    return NextResponse.json({ question }, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
