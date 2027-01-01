import { getSchema, type JSONContent } from '@tiptap/core';
import { AppError } from './errors';
import { extensions } from './extensions';

export const MAX_CONTENT_BYTES = 1_000_000;
export const EMPTY_DOC: JSONContent = { type: 'doc', content: [{ type: 'paragraph' }] };

const schema = getSchema(extensions);

export function validateContent(content: unknown): JSONContent {
  const json = JSON.stringify(content);
  if (!json) throw new AppError(400, 'Document content is missing');
  if (Buffer.byteLength(json) > MAX_CONTENT_BYTES) throw new AppError(413, 'Document is too large (1 MB limit)');
  try {
    const node = schema.nodeFromJSON(content);
    if (node.type.name !== 'doc') throw new Error('root must be a doc');
    node.check();
  } catch {
    throw new AppError(400, 'Document content is not valid');
  }
  return content as JSONContent;
}

export function validateTitle(title: unknown): string {
  const value = typeof title === 'string' ? title.trim() : '';
  if (!value) throw new AppError(400, 'Title cannot be empty');
  if (value.length > 200) throw new AppError(400, 'Title must be 200 characters or fewer');
  return value;
}
