import { NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError } from '@/lib/http';

export async function POST() {
  try {
    await getRepository().logout();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
