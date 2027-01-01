import type { JSONContent } from '@tiptap/core';

const escape = (value: string) => value.replace(/[\\`*_[\]<>#]/g, '\\$&');

function inline(nodes: JSONContent[] = []): string {
  return nodes
    .map((node) => {
      if (node.type === 'hardBreak') return '  \n';
      const marks = new Set((node.marks ?? []).map((mark) => mark.type));
      const raw = node.text ?? '';
      if (marks.has('code')) return `\`${raw}\``;
      // Markers must hug the words, so surrounding spaces are moved outside them.
      const [, lead, body, tail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw)!;
      if (!body) return raw;
      let out = escape(body);
      if (marks.has('bold')) out = `**${out}**`;
      if (marks.has('italic')) out = `*${out}*`;
      if (marks.has('strike')) out = `~~${out}~~`;
      if (marks.has('underline')) out = `<u>${out}</u>`; // Markdown has no underline
      return lead + out + tail;
    })
    .join('');
}

function block(node: JSONContent): string {
  const children = node.content ?? [];
  switch (node.type) {
    case 'heading':
      return `${'#'.repeat(node.attrs?.level ?? 1)} ${inline(children)}`;
    case 'paragraph':
      return inline(children);
    case 'bulletList':
    case 'orderedList':
      return children
        .map((item, index) => {
          const marker = node.type === 'orderedList' ? `${(node.attrs?.start ?? 1) + index}. ` : '- ';
          const body = (item.content ?? []).map(block).join('\n');
          return marker + body.replace(/\n/g, `\n${' '.repeat(marker.length)}`);
        })
        .join('\n');
    case 'blockquote':
      return children.map(block).join('\n\n').replace(/^/gm, '> ');
    case 'codeBlock':
      return `\`\`\`\n${children.map((child) => child.text ?? '').join('')}\n\`\`\``;
    case 'horizontalRule':
      return '---';
    default:
      return children.map(block).join('\n\n');
  }
}

export const toMarkdown = (doc: JSONContent) => `${(doc.content ?? []).map(block).join('\n\n').trim()}\n`;
