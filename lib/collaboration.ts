import type { JSONContent } from '@tiptap/core';
import { query } from './db';
import { getDocument, updateDocument } from './documents';
import { AppError } from './errors';

// Version history, comments and presence. Every function starts by loading the document
// for the caller, so the same access rules apply as for the document itself.

export type VersionSummary = { id: number; title: string; authorName: string; savedAt: string };
export type Version = VersionSummary & { content: JSONContent };
export type Comment = {
  id: number;
  authorId: string;
  authorName: string;
  quote: string;
  body: string;
  resolved: boolean;
  createdAt: string;
};
export type Presence = { userId: string; name: string; editing: boolean };

async function requireEditor(userId: string, documentId: string) {
  const document = await getDocument(userId, documentId);
  if (document.role === 'viewer') throw new AppError(403, 'You have view-only access');
  return document;
}

const number = (value: unknown) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) throw new AppError(404, 'Not found');
  return id;
};

const VERSION_COLUMNS = `v.id, v.title, u.name AS "authorName", v.saved_at AS "savedAt"`;

export async function listVersions(userId: string, documentId: string): Promise<VersionSummary[]> {
  await getDocument(userId, documentId);
  return query<VersionSummary>(
    `SELECT ${VERSION_COLUMNS} FROM versions v JOIN users u ON u.id = v.author_id
     WHERE v.document_id = $1 ORDER BY v.id DESC LIMIT 50`,
    [documentId],
  );
}

export async function getVersion(userId: string, documentId: string, versionId: unknown): Promise<Version> {
  await getDocument(userId, documentId);
  const [version] = await query<Version>(
    `SELECT ${VERSION_COLUMNS}, v.content FROM versions v JOIN users u ON u.id = v.author_id
     WHERE v.document_id = $1 AND v.id = $2`,
    [documentId, number(versionId)],
  );
  if (!version) throw new AppError(404, 'Version not found');
  return version;
}

/** Restoring is an ordinary save, so the text it replaces stays in history. */
export async function restoreVersion(userId: string, documentId: string, versionId: unknown) {
  const current = await requireEditor(userId, documentId);
  const old = await getVersion(userId, documentId, versionId);
  return updateDocument(userId, documentId, { title: old.title, content: old.content, version: current.version }, true);
}

export async function listComments(userId: string, documentId: string): Promise<Comment[]> {
  await getDocument(userId, documentId);
  return query<Comment>(
    `SELECT c.id, c.author_id AS "authorId", u.name AS "authorName", c.quote, c.body, c.resolved,
            c.created_at AS "createdAt"
     FROM comments c JOIN users u ON u.id = c.author_id
     WHERE c.document_id = $1 ORDER BY c.resolved, c.id DESC`,
    [documentId],
  );
}

export async function addComment(userId: string, documentId: string, body: unknown, quote: unknown) {
  await requireEditor(userId, documentId);
  const text = typeof body === 'string' ? body.trim() : '';
  if (!text) throw new AppError(400, 'Write a comment first');
  if (text.length > 2000) throw new AppError(400, 'Comments are limited to 2000 characters');
  await query('INSERT INTO comments (document_id, author_id, quote, body) VALUES ($1, $2, $3, $4)', [
    documentId,
    userId,
    typeof quote === 'string' ? quote.trim().slice(0, 300) : '',
    text,
  ]);
}

export async function resolveComment(userId: string, documentId: string, commentId: unknown, resolved: unknown) {
  await requireEditor(userId, documentId);
  await query('UPDATE comments SET resolved = $3 WHERE document_id = $1 AND id = $2', [
    documentId,
    number(commentId),
    resolved === true,
  ]);
}

/** Authors can delete their own comments; the owner can delete any. */
export async function deleteComment(userId: string, documentId: string, commentId: unknown) {
  const document = await requireEditor(userId, documentId);
  const deleted = await query(
    'DELETE FROM comments WHERE document_id = $1 AND id = $2 AND (author_id = $3 OR $4::boolean) RETURNING id',
    [documentId, number(commentId), userId, document.role === 'owner'],
  );
  if (!deleted.length) throw new AppError(403, 'You can only delete your own comments');
}

/** Records that this user has the document open and returns the other people who do. */
export async function heartbeat(userId: string, documentId: string, editing: unknown): Promise<Presence[]> {
  const document = await getDocument(userId, documentId);
  await query(
    `INSERT INTO presence (document_id, user_id, editing) VALUES ($1, $2, $3)
     ON CONFLICT (document_id, user_id) DO UPDATE SET editing = EXCLUDED.editing, seen_at = now()`,
    [documentId, userId, editing === true && document.role !== 'viewer'],
  );
  // Only people who still have access are shown.
  return query<Presence>(
    `SELECT u.id AS "userId", u.name, p.editing
     FROM presence p
     JOIN users u ON u.id = p.user_id
     JOIN documents d ON d.id = p.document_id
     LEFT JOIN shares s ON s.document_id = p.document_id AND s.user_id = p.user_id
     WHERE p.document_id = $1 AND p.user_id <> $2 AND p.seen_at > now() - interval '15 seconds'
       AND (d.owner_id = p.user_id OR s.user_id IS NOT NULL)
     ORDER BY u.name`,
    [documentId, userId],
  );
}
