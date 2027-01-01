import type { JSONContent } from '@tiptap/core';
import { generateJSON } from '@tiptap/html/server';
import mammoth from 'mammoth';
import { marked } from 'marked';
import { validateContent, validateTitle } from './content';
import { AppError } from './errors';
import { extensions } from './extensions';

export const MAX_UPLOAD_BYTES = 2_000_000;
export const ACCEPTED_TYPES = ['.txt', '.md', '.docx'];

function textToDoc(source: string): JSONContent {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  return {
    type: 'doc',
    content: lines.map((line) => (line ? { type: 'paragraph', content: [{ type: 'text', text: line }] } : { type: 'paragraph' })),
  };
}

// generateJSON keeps only what the editor schema allows, so scripts and unknown markup are dropped.
const htmlToDoc = (html: string) => generateJSON(html, extensions) as JSONContent;

function decode(bytes: Buffer): string {
  const value = bytes.toString('utf8').replace(/^\uFEFF/, '');
  if (value.includes('\u0000') || value.includes('\uFFFD')) {
    throw new AppError(400, 'This file is not UTF-8 text');
  }
  return value;
}

export async function importFile(name: string, bytes: Buffer) {
  const extension = name.slice(name.lastIndexOf('.')).toLowerCase();
  if (!ACCEPTED_TYPES.includes(extension)) {
    throw new AppError(415, `Only ${ACCEPTED_TYPES.join(', ')} files are supported`);
  }
  if (!bytes.length) throw new AppError(400, 'The file is empty');
  if (bytes.length > MAX_UPLOAD_BYTES) throw new AppError(413, 'File is too large (2 MB limit)');

  let content: JSONContent;
  if (extension === '.txt') {
    content = textToDoc(decode(bytes));
  } else if (extension === '.md') {
    content = htmlToDoc(await marked.parse(decode(bytes)));
  } else {
    // Images are skipped: the editor has no image support.
    const result = await mammoth
      .convertToHtml({ buffer: bytes }, { styleMap: ['u => u'], convertImage: mammoth.images.imgElement(async () => ({ src: '' })) })
      .catch(() => {
        throw new AppError(400, 'Could not read this .docx file');
      });
    content = htmlToDoc(result.value);
  }

  const base = name.slice(0, name.lastIndexOf('.')).trim().slice(0, 200) || 'Imported document';
  return { title: validateTitle(base), content: validateContent(content) };
}
