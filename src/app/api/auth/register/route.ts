import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { enforceRateLimit, jsonError } from '@/lib/http';
import { RegisterSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, 'auth:register', 20, 60_000);
  if (limited) return limited;

  try {
    const body = await req.json();
    const input = RegisterSchema.parse(body);
    const repo = getRepository();
    const result = await repo.register(input);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
