import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { enforceRateLimit, jsonError } from '@/lib/http';
import { LoginSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, 'auth:login', 30, 60_000);
  if (limited) return limited;

  try {
    const body = await req.json();
    const input = LoginSchema.parse(body);
    const repo = getRepository();
    const user = await repo.login(input);
    return NextResponse.json({ user });
  } catch (err) {
    return jsonError(err);
  }
}
