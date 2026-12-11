import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';
import { PublishQuestionsSchema } from '@/lib/validation';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const input = PublishQuestionsSchema.parse(body);
    const result = await getRepository().publishQuestions(
      user.id,
      id,
      input.questionIds
    );
    return NextResponse.json(result);
  } catch (err) {
    return jsonError(err);
  }
}
