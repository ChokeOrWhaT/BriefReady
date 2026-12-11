import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';
import { UpdateTaskSchema } from '@/lib/validation';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const user = await requireUser();
    const { id, taskId } = await context.params;
    const body = await req.json();
    const input = UpdateTaskSchema.parse(body);
    const task = await getRepository().updateTask(user.id, id, taskId, input);
    return NextResponse.json({ task });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const user = await requireUser();
    const { id, taskId } = await context.params;
    await getRepository().deleteTask(user.id, id, taskId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
