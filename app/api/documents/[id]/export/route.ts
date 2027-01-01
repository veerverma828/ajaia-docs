import { getDocument } from '@/lib/documents';
import { handle, type Params } from '@/lib/http';
import { toMarkdown } from '@/lib/markdown';
import { requireUser } from '@/lib/session';

export const GET = (_: Request, { params }: Params) =>
  handle(async () => {
    const document = await getDocument((await requireUser()).id, (await params).id);
    const name = `${document.title.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'document'}.md`;
    return new Response(toMarkdown(document.content), {
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename="document.md"; filename*=UTF-8''${encodeURIComponent(name)}`,
      },
    });
  });
