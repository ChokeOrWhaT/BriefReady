import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '@/lib/auth/permissions';
import { getRepository } from '@/lib/data';
import { checkRateLimit } from '@/lib/security/rate-limit';
import type { Profile } from '@/lib/types';

export function jsonError(err: unknown) {
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: err.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }
  if (
    err instanceof UnauthorizedError ||
    err instanceof ForbiddenError ||
    err instanceof NotFoundError ||
    err instanceof BadRequestError
  ) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error('Unhandled API error:', err);
  return NextResponse.json(
    { error: 'An unexpected error occurred on the server.' },
    { status: 500 }
  );
}

export async function requireUser(): Promise<Profile> {
  const repo = getRepository();
  const user = await repo.getSessionUser();
  if (!user) throw new UnauthorizedError('Please log in to continue.');
  return user;
}

export function enforceRateLimit(
  req: NextRequest,
  scope: string,
  maxRequests = 30,
  windowMs = 60_000
): NextResponse | null {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const result = checkRateLimit(`${scope}:${ip}`, maxRequests, windowMs);
  if (!result.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      { status: 429 }
    );
  }
  return null;
}
