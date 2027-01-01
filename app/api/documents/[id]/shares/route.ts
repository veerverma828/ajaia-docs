import { listShares, shareDocument, unshareDocument } from '@/lib/documents';
import { body, handle, type Params } from '@/lib/http';
import { requireUser } from '@/lib/session';

export const GET = (_: Request, { params }: Params) =>
  handle(async () => listShares((await requireUser()).id, (await params).id));

export const POST = (request: Request, { params }: Params) =>
  handle(async () => {
    const user = await requireUser();
    const { email, role } = await body(request);
    const { id } = await params;
    await shareDocument(user.id, id, email, role);
    return listShares(user.id, id);
  });

export const DELETE = (request: Request, { params }: Params) =>
  handle(async () => {
    const user = await requireUser();
    const { userId } = await body(request);
    const { id } = await params;
    await unshareDocument(user.id, id, userId);
    return listShares(user.id, id);
  });
