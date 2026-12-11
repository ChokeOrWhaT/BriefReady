import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { enforceRateLimit, jsonError } from '@/lib/http';
import { ForgotPasswordSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, 'auth:forgot', 15, 60_000);
  if (limited) return limited;

  try {
    const body = await req.json();
    const input = ForgotPasswordSchema.parse(body);
    const result = await getRepository().requestPasswordReset(input.email);
    return NextResponse.json(result);
  } catch (err) {
    return jsonError(err);
  }
}
