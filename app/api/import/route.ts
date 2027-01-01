import { createDocument } from '@/lib/documents';
import { AppError } from '@/lib/errors';
import { handle } from '@/lib/http';
import { importFile, MAX_UPLOAD_BYTES } from '@/lib/import';
import { requireUser } from '@/lib/session';

export const POST = (request: Request) =>
  handle(async () => {
    const user = await requireUser();
    const form = await request.formData().catch(() => null);
    const file = form?.get('file');
    if (!(file instanceof File)) throw new AppError(400, 'Choose a file to import');
    if (file.size > MAX_UPLOAD_BYTES) throw new AppError(413, 'File is too large (2 MB limit)');
    const { title, content } = await importFile(file.name, Buffer.from(await file.arrayBuffer()));
    return createDocument(user.id, title, content);
  });
