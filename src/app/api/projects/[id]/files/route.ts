import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { BadRequestError } from '@/lib/auth/permissions';
import { getRepository } from '@/lib/data';
import { enforceRateLimit, jsonError, requireUser } from '@/lib/http';
import {
  ALLOWED_FILE_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  DocumentCategorySchema,
  MAX_FILE_SIZE_BYTES,
} from '@/lib/validation';

const EXT_TO_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx':
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.pptx':
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const limited = enforceRateLimit(req, 'files:upload', 20, 60_000);
  if (limited) return limited;

  try {
    const user = await requireUser();
    const { id } = await context.params;
    const form = await req.formData();
    const file = form.get('file');
    const sharedWithClient = form.get('sharedWithClient') === 'true';
    const rawCategory = String(form.get('category') || 'Brief / Specs');
    const parsedCategory = DocumentCategorySchema.safeParse(rawCategory);
    const category = parsedCategory.success ? parsedCategory.data : 'Brief / Specs';

    if (!(file instanceof File)) {
      throw new BadRequestError('Please select a file to upload.');
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestError('File size must be between 1 byte and 10 MB.');
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!(ALLOWED_FILE_EXTENSIONS as readonly string[]).includes(ext)) {
      throw new BadRequestError(
        `Unsupported file extension "${ext}". Allowed: PDF, DOCX, XLSX, PPTX, PNG, JPG, WEBP.`
      );
    }

    const resolvedMime =
      file.type && ALLOWED_MIME_TYPES.has(file.type)
        ? file.type
        : EXT_TO_MIME[ext];

    if (!resolvedMime || !ALLOWED_MIME_TYPES.has(resolvedMime)) {
      throw new BadRequestError('Unsupported file MIME type.');
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const resource = await getRepository().uploadFile(user.id, id, {
      fileName: file.name,
      mimeType: resolvedMime,
      sizeBytes: file.size,
      buffer,
      sharedWithClient,
      category,
    });

    return NextResponse.json({ file: resource }, { status: 201 });
  } catch (err) {
    return jsonError(err);
  }
}
