import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError } from '@/lib/http';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { token?: string };
    if (!body.token) {
      return NextResponse.json({ error: 'Token is required.' }, { status: 400 });
    }
    const result = await getRepository().verifyEmailToken(body.token);
    return NextResponse.json(result);
  } catch (err) {
    return jsonError(err);
  }
}
