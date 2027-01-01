'use client';
import { useEditorState, type Editor } from '@tiptap/react';

// These are rendered only once the editor exists, so the first value is already correct.

export function Outline({ editor }: { editor: Editor }) {
  const headings = useEditorState({
    editor,
    selector: ({ editor }) => {
      const found: { text: string; level: number; pos: number }[] = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'heading' && node.textContent.trim()) {
          found.push({ text: node.textContent, level: node.attrs.level, pos });
        }
      });
      return found;
    },
  });

  const jumpTo = (pos: number) =>
    (editor.view.nodeDOM(pos) as HTMLElement | null)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (!headings.length) return <p className="muted">Add headings to navigate your document.</p>;
  return headings.map((h) => (
    <button key={h.pos} className={`level-${h.level}`} onClick={() => jumpTo(h.pos)}>
      {h.text}
    </button>
  ));
}

export function WordCount({ editor }: { editor: Editor }) {
  const words = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor.state.doc.textBetween(0, editor.state.doc.content.size, ' ').split(/\s+/).filter(Boolean).length,
  });
  return <p className="count muted">{words} {words === 1 ? 'word' : 'words'}</p>;
}
