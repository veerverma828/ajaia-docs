'use client';
import { useEditorState, type Editor } from '@tiptap/react';
import { useEffect, type ReactNode } from 'react';
import { Icon } from './Icon';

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

  // iOS draws the keyboard over fixed elements, so expose its height to CSS.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      const covered = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      document.documentElement.style.setProperty('--keyboard', `${covered}px`);
    };
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    };
  }, []);

  const button = (label: ReactNode, title: string, on: boolean, run: () => void, disabled = false) => (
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
      {button(<b>B</b>, 'Bold (Ctrl+B)', active.bold, () => chain().toggleBold().run())}
      {button(<em>I</em>, 'Italic (Ctrl+I)', active.italic, () => chain().toggleItalic().run())}
      {button(<u>U</u>, 'Underline (Ctrl+U)', active.underline, () => chain().toggleUnderline().run())}
      <i />
      {button('Text', 'Normal text', active.paragraph && !active.bullet && !active.ordered, () => chain().setParagraph().run())}
      {([1, 2, 3] as const).map((level) =>
        button(`H${level}`, `Heading ${level}`, active[`h${level}`], () => chain().toggleHeading({ level }).run()),
      )}
      <i />
      {button(<Icon name="bullets" />, 'Bulleted list', active.bullet, () => chain().toggleBulletList().run())}
      {button(<Icon name="numbers" />, 'Numbered list', active.ordered, () => chain().toggleOrderedList().run())}
      <i />
      {button(<Icon name="undo" />, 'Undo (Ctrl+Z)', false, () => chain().undo().run(), !active.canUndo)}
      {button(<Icon name="redo" />, 'Redo (Ctrl+Y)', false, () => chain().redo().run(), !active.canRedo)}
    </div>
  );
}
