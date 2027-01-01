import { getVersion, listVersions, restoreVersion } from '@/lib/collaboration';
import { body, handle, type Params } from '@/lib/http';
import { requireUser } from '@/lib/session';

export const GET = (request: Request, { params }: Params) =>
  handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const versionId = new URL(request.url).searchParams.get('version');
    return versionId ? getVersion(user.id, id, versionId) : listVersions(user.id, id);
  });

export const POST = (request: Request, { params }: Params) =>
  handle(async () => {
    const user = await requireUser();
    const { versionId } = await body(request);
    return restoreVersion(user.id, (await params).id, versionId);
  });
