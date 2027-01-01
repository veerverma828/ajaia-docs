import { heartbeat } from '@/lib/collaboration';
import { body, handle, type Params } from '@/lib/http';
import { requireUser } from '@/lib/session';

export const POST = (request: Request, { params }: Params) =>
  handle(async () => {
    const user = await requireUser();
    const { editing } = await body(request);
    return heartbeat(user.id, (await params).id, editing);
  });
