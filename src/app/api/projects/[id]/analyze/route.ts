import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { enforceRateLimit, jsonError, requireUser } from '@/lib/http';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const limited = enforceRateLimit(req, 'ai:analyze', 20, 60_000);
  if (limited) return limited;

  try {
    const user = await requireUser();
    const { id } = await context.params;
    const version = await getRepository().analyzeProject(user.id, id);
    return NextResponse.json({ version }, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = (await req.json()) as { versionId?: string };
    if (!body.versionId) {
      return NextResponse.json({ error: 'versionId is required.' }, { status: 400 });
    }
    const version = await getRepository().markAnalysisReviewed(
      user.id,
      id,
      body.versionId
    );
    return NextResponse.json({ version });
  } catch (err) {
    return jsonError(err);
  }
}
