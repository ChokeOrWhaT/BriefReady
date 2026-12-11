import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';
import { CreateProjectSchema } from '@/lib/validation';

export async function GET() {
  try {
    const user = await requireUser();
    const projects = await getRepository().listProjectsForUser(user.id);
    return NextResponse.json({ projects });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const input = CreateProjectSchema.parse(body);
    const project = await getRepository().createProject(user.id, input);
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
