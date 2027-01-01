import { createDocument, listDocuments } from '@/lib/documents';
import { handle } from '@/lib/http';
import { requireUser } from '@/lib/session';

export const GET = () => handle(async () => listDocuments((await requireUser()).id));

export const POST = () => handle(async () => createDocument((await requireUser()).id));
