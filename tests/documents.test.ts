import { beforeAll, describe, expect, it } from 'vitest';
import {
  createDocument,
  deleteDocument,
  getDocument,
  listDocuments,
  shareDocument,
  unshareDocument,
  updateDocument,
} from '@/lib/documents';

const paragraph = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

describe('document access', () => {
  let id: string;
  beforeAll(async () => {
    id = (await createDocument('alice', 'Plan', paragraph('v1'))).id;
  });

  it('is private to its owner until shared', async () => {
    await expect(getDocument('bob', id)).rejects.toMatchObject({ status: 404 });
    expect((await listDocuments('bob')).map((d) => d.id)).not.toContain(id);
  });

  it('lets a viewer read but not write, share or delete', async () => {
    await shareDocument('alice', id, 'BOB@example.com', 'viewer');
    expect((await getDocument('bob', id)).role).toBe('viewer');
    await expect(updateDocument('bob', id, { content: paragraph('x'), version: 1 })).rejects.toMatchObject({ status: 403 });
    await expect(shareDocument('bob', id, 'carol@example.com', 'editor')).rejects.toMatchObject({ status: 403 });
    await expect(deleteDocument('bob', id)).rejects.toMatchObject({ status: 403 });
  });

  it('lets an editor write, and refuses a save based on a stale version', async () => {
    await shareDocument('alice', id, 'bob@example.com', 'editor');
    await expect(updateDocument('bob', id, { content: paragraph('from bob'), version: 1 })).resolves.toEqual({ version: 2 });
    await expect(updateDocument('alice', id, { content: paragraph('stale'), version: 1 })).rejects.toMatchObject({ status: 409 });
    expect((await getDocument('alice', id)).content).toEqual(paragraph('from bob'));
  });

  it('removes access when unshared', async () => {
    await unshareDocument('alice', id, 'bob');
    await expect(getDocument('bob', id)).rejects.toMatchObject({ status: 404 });
  });

  it('validates input', async () => {
    await expect(updateDocument('alice', id, { title: '  ', version: 2 })).rejects.toMatchObject({ status: 400 });
    await expect(updateDocument('alice', id, { content: { type: 'script' }, version: 2 })).rejects.toMatchObject({ status: 400 });
    await expect(shareDocument('alice', id, 'nobody@example.com', 'editor')).rejects.toMatchObject({ status: 404 });
    await expect(getDocument('alice', 'not-a-uuid')).rejects.toMatchObject({ status: 404 });
  });
});
