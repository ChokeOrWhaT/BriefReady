import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError } from '@/lib/http';
import { ResetPasswordSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const input = ResetPasswordSchema.parse(body);
    await getRepository().resetPassword(input);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
