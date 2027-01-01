'use client';
import { useEditorState, type Editor } from '@tiptap/react';

export function Toolbar({ editor }: { editor: Editor }) {
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      h1: editor.isActive('heading', { level: 1 }),
      h2: editor.isActive('heading', { level: 2 }),
      h3: editor.isActive('heading', { level: 3 }),
      paragraph: editor.isActive('paragraph'),
      bullet: editor.isActive('bulletList'),
      ordered: editor.isActive('orderedList'),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  const button = (label: string, title: string, on: boolean, run: () => void, disabled = false) => (
    <button
      key={title}
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={on}
      disabled={disabled}
      // Keeps the text selection while clicking the toolbar.
      onMouseDown={(e) => e.preventDefault()}
      onClick={run}
    >
      {label}
    </button>
  );

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      {button('B', 'Bold (Ctrl+B)', active.bold, () => chain().toggleBold().run())}
      {button('I', 'Italic (Ctrl+I)', active.italic, () => chain().toggleItalic().run())}
      {button('U', 'Underline (Ctrl+U)', active.underline, () => chain().toggleUnderline().run())}
      <i />
      {button('Text', 'Normal text', active.paragraph && !active.bullet && !active.ordered, () => chain().setParagraph().run())}
      {([1, 2, 3] as const).map((level) =>
        button(`H${level}`, `Heading ${level}`, active[`h${level}`], () => chain().toggleHeading({ level }).run()),
      )}
      <i />
      {button('• List', 'Bulleted list', active.bullet, () => chain().toggleBulletList().run())}
      {button('1. List', 'Numbered list', active.ordered, () => chain().toggleOrderedList().run())}
      <i />
      {button('Undo', 'Undo (Ctrl+Z)', false, () => chain().undo().run(), !active.canUndo)}
      {button('Redo', 'Redo (Ctrl+Y)', false, () => chain().redo().run(), !active.canRedo)}
    </div>
  );
}
