import { NextRequest, NextResponse } from 'next/server';
import { getRepository } from '@/lib/data';
import { jsonError, requireUser } from '@/lib/http';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string; fileId: string }> }
) {
  try {
    const user = await requireUser();
    const { id, fileId } = await context.params;
    const result = await getRepository().getFileDownload(user.id, id, fileId);

    if (result.kind === 'signed_url') {
      return NextResponse.redirect(result.url);
    }

    const safeFileName = result.fileName.replace(/["\r\n]/g, '_');
    return new NextResponse(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        'Content-Type': result.mimeType,
        'Content-Disposition': `attachment; filename="${safeFileName}"`,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    return jsonError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string; fileId: string }> }
) {
  try {
    const user = await requireUser();
    const { id, fileId } = await context.params;
    const body = (await req.json()) as { sharedWithClient?: boolean };
    const file = await getRepository().toggleFileShare(
      user.id,
      id,
      fileId,
      Boolean(body.sharedWithClient)
    );
    return NextResponse.json({ file });
  } catch (err) {
    return jsonError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string; fileId: string }> }
) {
  try {
    const user = await requireUser();
    const { id, fileId } = await context.params;
    await getRepository().deleteFile(user.id, id, fileId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
