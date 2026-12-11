import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';
import { UpdateProfileSchema } from '@/lib/validation';

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json({ user });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const input = UpdateProfileSchema.parse(body);
    const updated = await getRepository().updateProfile(user.id, input);
    return NextResponse.json({ user: updated });
  } catch (err) {
    return jsonError(err);
  }
}
