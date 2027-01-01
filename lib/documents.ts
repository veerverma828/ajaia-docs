import type { JSONContent } from '@tiptap/core';
import { EMPTY_DOC, validateContent, validateTitle } from './content';
import { query } from './db';
import { AppError } from './errors';

export type Role = 'owner' | 'editor' | 'viewer';
export type User = { id: string; name: string; email: string };
export type DocumentSummary = { id: string; title: string; role: Role; ownerName: string; updatedAt: string; preview: string };
export type DocumentDetail = DocumentSummary & { content: JSONContent; version: number };
export type Share = { userId: string; name: string; email: string; role: 'editor' | 'viewer' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// $1 is always the current user. A row is visible only to its owner or someone it is shared with.
const VISIBLE = `
  SELECT d.id, d.title, d.content, d.version, d.updated_at, u.name AS owner_name,
         CASE WHEN d.owner_id = $1 THEN 'owner' ELSE s.role END AS role
  FROM documents d
  JOIN users u ON u.id = d.owner_id
  LEFT JOIN shares s ON s.document_id = d.id AND s.user_id = $1
  WHERE (d.owner_id = $1 OR s.user_id IS NOT NULL)`;

type Row = {
  id: string;
  title: string;
  content: JSONContent;
  version: number;
  updated_at: Date;
  owner_name: string;
  role: Role;
};

const summary = (row: Row): DocumentSummary => ({
  id: row.id,
  title: row.title,
  role: row.role,
  ownerName: row.owner_name,
  updatedAt: new Date(row.updated_at).toISOString(),
  preview: previewText(row.content),
});

/** First lines of a document as plain text, for the dashboard cards. */
function previewText(node: JSONContent): string {
  const lines: string[] = [];
  const text = (n: JSONContent): string => n.text ?? (n.content ?? []).map(text).join('');
  const walk = (n: JSONContent) => {
    if (lines.join('\n').length > 220) return;
    if (n.type === 'paragraph' || n.type === 'heading' || n.type === 'codeBlock') {
      const line = text(n).trim();
      if (line) lines.push(line);
    } else n.content?.forEach(walk);
  };
  walk(node);
  return lines.join('\n').slice(0, 220);
}

export async function listUsers(): Promise<User[]> {
  return query<User>('SELECT id, name, email FROM users ORDER BY name');
}

export async function findUser(id: string): Promise<User | null> {
  const [user] = await query<User>('SELECT id, name, email FROM users WHERE id = $1', [id]);
  return user ?? null;
}

export async function listDocuments(userId: string): Promise<DocumentSummary[]> {
  const rows = await query<Row>(`${VISIBLE} ORDER BY d.updated_at DESC`, [userId]);
  return rows.map(summary);
}

/** Missing and forbidden documents both return 404 so that ids cannot be probed. */
export async function getDocument(userId: string, id: string): Promise<DocumentDetail> {
  const [row] = UUID.test(id) ? await query<Row>(`${VISIBLE} AND d.id = $2`, [userId, id]) : [];
  if (!row) throw new AppError(404, 'Document not found');
  return { ...summary(row), content: row.content, version: row.version };
}

export async function createDocument(userId: string, title = 'Untitled document', content: unknown = EMPTY_DOC) {
  const [row] = await query<{ id: string }>(
    'INSERT INTO documents (owner_id, title, content) VALUES ($1, $2, $3) RETURNING id',
    [userId, validateTitle(title), JSON.stringify(validateContent(content))],
  );
  return getDocument(userId, row.id);
}

/**
 * Saves a title and/or content. The caller sends the version it started from, and the write
 * only happens if that is still current, so one editor cannot silently overwrite another.
 */
export async function updateDocument(
  userId: string,
  id: string,
  changes: { title?: unknown; content?: unknown; version: unknown },
  keepVersion = false, // Always record the replaced text, e.g. before a restore.
) {
  const current = await getDocument(userId, id);
  if (current.role === 'viewer') throw new AppError(403, 'You have view-only access');
  if (!Number.isInteger(changes.version)) throw new AppError(400, 'Version is required');

  const title = changes.title === undefined ? null : validateTitle(changes.title);
  const content = changes.content === undefined ? null : JSON.stringify(validateContent(changes.content));

  const [row] = await query<{ version: number }>(
    `WITH old AS (
       SELECT id, title, content, owner_id, updated_by, updated_at FROM documents WHERE id = $1 AND version = $2
     ), saved AS (
       UPDATE documents
       SET title = COALESCE($3, title), content = COALESCE($4::jsonb, content),
           version = version + 1, updated_at = now(), updated_by = $5
       WHERE id = $1 AND version = $2
       RETURNING version
     ), history AS (
       -- Keep what is being replaced: when another person takes over, or at most once a minute.
       INSERT INTO versions (document_id, title, content, author_id, saved_at)
       SELECT old.id, old.title, old.content, COALESCE(old.updated_by, old.owner_id), old.updated_at
       FROM old, saved
       WHERE $6::boolean
          OR COALESCE(old.updated_by, old.owner_id) <> $5
          OR NOT EXISTS (
               SELECT 1 FROM versions v
               WHERE v.document_id = old.id AND v.created_at > now() - interval '1 minute')
     )
     SELECT version FROM saved`,
    [id, changes.version, title, content, userId, keepVersion],
  );
  if (!row) throw new AppError(409, 'Someone else saved a newer version of this document');
  return { version: row.version };
}

async function requireOwner(userId: string, id: string) {
  const document = await getDocument(userId, id);
  if (document.role !== 'owner') throw new AppError(403, 'Only the owner can do this');
}

export async function deleteDocument(userId: string, id: string) {
  await requireOwner(userId, id);
  await query('DELETE FROM documents WHERE id = $1', [id]);
}

export async function listShares(userId: string, id: string): Promise<Share[]> {
  await requireOwner(userId, id);
  return query<Share>(
    `SELECT u.id AS "userId", u.name, u.email, s.role
     FROM shares s JOIN users u ON u.id = s.user_id
     WHERE s.document_id = $1 ORDER BY u.name`,
    [id],
  );
}

export async function shareDocument(userId: string, id: string, email: unknown, role: unknown) {
  await requireOwner(userId, id);
  if (role !== 'viewer' && role !== 'editor') throw new AppError(400, 'Role must be viewer or editor');
  const address = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!address) throw new AppError(400, 'Enter an email address');
  const [target] = await query<User>('SELECT id, name, email FROM users WHERE lower(email) = $1', [address]);
  if (!target) throw new AppError(404, `No user with the email ${address}`);
  if (target.id === userId) throw new AppError(400, 'You already own this document');
  await query(
    `INSERT INTO shares (document_id, user_id, role) VALUES ($1, $2, $3)
     ON CONFLICT (document_id, user_id) DO UPDATE SET role = EXCLUDED.role`,
    [id, target.id, role],
  );
}

export async function unshareDocument(userId: string, id: string, targetId: unknown) {
  await requireOwner(userId, id);
  await query('DELETE FROM shares WHERE document_id = $1 AND user_id = $2', [id, String(targetId)]);
}
