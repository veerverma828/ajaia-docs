import { deleteDocument, getDocument, updateDocument } from '@/lib/documents';
import { body, handle, type Params } from '@/lib/http';
import { requireUser } from '@/lib/session';

export const GET = (_: Request, { params }: Params) =>
  handle(async () => getDocument((await requireUser()).id, (await params).id));

export const PATCH = (request: Request, { params }: Params) =>
  handle(async () => {
    const user = await requireUser();
    const { title, content, version } = await body(request);
    return updateDocument(user.id, (await params).id, { title, content, version });
  });

export const DELETE = (_: Request, { params }: Params) =>
  handle(async () => deleteDocument((await requireUser()).id, (await params).id));
