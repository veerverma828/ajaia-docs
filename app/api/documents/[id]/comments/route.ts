import { addComment, deleteComment, listComments, resolveComment } from '@/lib/collaboration';
import { body, handle, type Params } from '@/lib/http';
import { requireUser } from '@/lib/session';

export const GET = (_: Request, { params }: Params) =>
  handle(async () => listComments((await requireUser()).id, (await params).id));

// Each change answers with the updated list.
const change = (work: (userId: string, id: string, data: Record<string, unknown>) => Promise<void>) =>
  (request: Request, { params }: Params) =>
    handle(async () => {
      const user = await requireUser();
      const { id } = await params;
      await work(user.id, id, await body(request));
      return listComments(user.id, id);
    });

export const POST = change((userId, id, data) => addComment(userId, id, data.body, data.quote));
export const PATCH = change((userId, id, data) => resolveComment(userId, id, data.commentId, data.resolved));
export const DELETE = change((userId, id, data) => deleteComment(userId, id, data.commentId));
