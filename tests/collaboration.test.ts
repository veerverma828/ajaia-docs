import { beforeAll, describe, expect, it } from 'vitest';
import {
  addComment,
  deleteComment,
  getVersion,
  heartbeat,
  listComments,
  listVersions,
  restoreVersion,
} from '@/lib/collaboration';
import { createDocument, getDocument, shareDocument, unshareDocument, updateDocument } from '@/lib/documents';

const paragraph = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

describe('history, comments and presence', () => {
  let id: string;
  beforeAll(async () => {
    id = (await createDocument('alice', 'Notes', paragraph('first'))).id;
    await shareDocument('alice', id, 'bob@example.com', 'editor');
    await shareDocument('alice', id, 'carol@example.com', 'viewer');
  });

  it('keeps replaced text and restores it', async () => {
    await updateDocument('alice', id, { content: paragraph('second'), version: 1 });
    await updateDocument('bob', id, { content: paragraph('third'), version: 2 });
    const versions = await listVersions('alice', id);
    expect(versions.map((v) => v.authorName)).toEqual(['Alice Chen', 'Alice Chen']);
    const oldest = versions[versions.length - 1];
    expect((await getVersion('carol', id, oldest.id)).content).toEqual(paragraph('first'));

    await expect(restoreVersion('carol', id, oldest.id)).rejects.toMatchObject({ status: 403 });
    await restoreVersion('alice', id, oldest.id);
    expect((await getDocument('alice', id)).content).toEqual(paragraph('first'));
    // The text that was replaced by the restore is not lost.
    expect((await getVersion('alice', id, (await listVersions('alice', id))[0].id)).content).toEqual(paragraph('third'));
  });

  it('keeps one copy per minute for one writer and rejects bad version ids', async () => {
    const own = (await createDocument('alice', 'Draft', paragraph('one'))).id;
    await updateDocument('alice', own, { content: paragraph('two'), version: 1 });
    await updateDocument('alice', own, { content: paragraph('three'), version: 2 });
    const [only, ...rest] = await listVersions('alice', own);
    expect(rest).toEqual([]);
    expect((await getVersion('alice', own, only.id)).content).toEqual(paragraph('one'));

    await expect(getVersion('alice', id, only.id)).rejects.toMatchObject({ status: 404 });
    await expect(getVersion('alice', own, '99999999999')).rejects.toMatchObject({ status: 404 });
    await expect(listVersions('bob', own)).rejects.toMatchObject({ status: 404 });
  });

  it('lets editors comment, viewers only read, and protects other people’s comments', async () => {
    await addComment('bob', id, 'Looks good', 'first');
    const [comment] = await listComments('carol', id);
    expect(comment).toMatchObject({ authorName: 'Bob Singh', quote: 'first', resolved: false });
    await expect(addComment('carol', id, 'hi', '')).rejects.toMatchObject({ status: 403 });
    await expect(addComment('bob', id, '  ', '')).rejects.toMatchObject({ status: 400 });
    await addComment('alice', id, 'Thanks', '');
    const fromAlice = (await listComments('bob', id)).find((c) => c.authorId === 'alice')!;
    await expect(deleteComment('bob', id, fromAlice.id)).rejects.toMatchObject({ status: 403 });
    await deleteComment('alice', id, comment.id);
    expect(await listComments('alice', id)).toHaveLength(1);
  });

  it('shows who else is here, only while they have access', async () => {
    await heartbeat('bob', id, true);
    expect(await heartbeat('alice', id, false)).toEqual([{ userId: 'bob', name: 'Bob Singh', editing: true }]);
    await unshareDocument('alice', id, 'bob');
    expect(await heartbeat('alice', id, false)).toEqual([]);
    await expect(heartbeat('bob', id, false)).rejects.toMatchObject({ status: 404 });
  });
});
