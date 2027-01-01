import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { importFile } from '@/lib/import';
import { toMarkdown } from '@/lib/markdown';

const md = '# Title\n\nSome **bold** and *italic* text.\n\n- one\n- two\n\n1. first\n2. second\n';

describe('file import and export', () => {
  it('keeps Markdown structure through import and export', async () => {
    const { title, content } = await importFile('notes.md', Buffer.from(md));
    expect(title).toBe('notes');
    expect(content.content?.map((n) => n.type)).toEqual(['heading', 'paragraph', 'bulletList', 'orderedList']);
    expect(toMarkdown(content)).toBe(md);
  });

  it('drops scripts and unsafe markup', async () => {
    const { content } = await importFile('x.md', Buffer.from('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\nsafe'));
    expect(JSON.stringify(content)).not.toMatch(/alert|onerror/);
  });

  it('keeps plain text lines as typed', async () => {
    const { content } = await importFile('a.txt', Buffer.from('# not a heading\r\n<b>x</b>'));
    expect(content.content?.map((n) => n.content?.[0].text)).toEqual(['# not a heading', '<b>x</b>']);
  });

  it('rejects unsupported, empty, binary and broken files', async () => {
    await expect(importFile('a.pdf', Buffer.from('x'))).rejects.toMatchObject({ status: 415 });
    await expect(importFile('a.txt', Buffer.alloc(0))).rejects.toMatchObject({ status: 400 });
    await expect(importFile('a.txt', Buffer.from([0, 1, 2]))).rejects.toMatchObject({ status: 400 });
    await expect(importFile('a.docx', Buffer.from('not a zip'))).rejects.toMatchObject({ status: 400 });
  });
});

describe('.docx import', () => {
  it('keeps headings, bold, italic and underline', async () => {
    const { content } = await importFile('sample.docx', readFileSync(new URL('./fixtures/sample.docx', import.meta.url)));
    expect(toMarkdown(content)).toBe('# Quarterly plan\n\n**Bold** *italic* <u>underlined</u>\n');
  });
});
