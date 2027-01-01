'use client';
import { EditorContent, useEditor } from '@tiptap/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { DocumentDetail } from '@/lib/documents';
import { extensions } from '@/lib/extensions';
import { api } from './api';
import { Icon } from './Icon';
import { Outline, WordCount } from './Outline';
import { ShareDialog } from './ShareDialog';
import { Toolbar } from './Toolbar';
import { useAutosave, type SaveState } from './useAutosave';

const LABELS: Record<SaveState, string> = {
  saved: 'Saved',
  unsaved: 'Unsaved changes',
  saving: 'Saving…',
  error: 'Not saved',
  conflict: 'Not saved: newer version exists',
};

export function DocumentEditor({ document }: { document: DocumentDetail }) {
  const router = useRouter();
  const canEdit = document.role !== 'viewer';
  const [title, setTitle] = useState(document.title);
  const [sharing, setSharing] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false); // Small screens only.
  const [failure, setFailure] = useState('');
  const { state, error, change, flush, overwrite, adopt } = useAutosave(document.id, document.version);

  const editor = useEditor({
    extensions,
    content: document.content,
    editable: canEdit,
    immediatelyRender: false,
    editorProps: { attributes: { 'aria-label': 'Document body', class: 'prose' } },
    onUpdate: ({ editor }) => change({ content: editor.getJSON() }),
  });

  // The router may show a cached copy (for example after Back), so check for a newer version.
  useEffect(() => {
    if (!editor) return;
    api<DocumentDetail>(`/api/documents/${document.id}`).then((latest) => {
      if (!adopt(latest.version)) return;
      editor.commands.setContent(latest.content, { emitUpdate: false });
      setTitle(latest.title);
    }, () => {});
  }, [editor, document.id, adopt]);

  async function run(work: () => Promise<unknown>) {
    setFailure('');
    try {
      await work();
    } catch (e) {
      setFailure((e as Error).message);
    }
  }

  function rename(value: string) {
    setTitle(value);
    if (value.trim()) change({ title: value.trim() });
  }

  async function remove() {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    await run(async () => {
      await api(`/api/documents/${document.id}`, { method: 'DELETE' });
      router.push('/');
      router.refresh();
    });
  }

  return (
    <main className="editor-page">
      <div className="editor-bar">
        <div className="titlebar">
          <Link href="/" className="button ghost icon" title="All documents" aria-label="All documents"><Icon name="back" /></Link>
          <input
            className="title"
            aria-label="Document title"
            value={title}
            maxLength={200}
            readOnly={!canEdit}
            onChange={(e) => rename(e.target.value)}
            onBlur={() => !title.trim() && rename('Untitled document') /* never leave it blank */}
          />
          <span className={`status ${canEdit ? state : 'view'}`} role="status">{canEdit ? LABELS[state] : 'View only'}</span>
          <span className="spacer" />
          <button className="icon outline-toggle" title="Outline" aria-label="Outline" aria-expanded={outlineOpen} onClick={() => setOutlineOpen(!outlineOpen)}>
            <Icon name="bullets" />
          </button>
          <a className="button export" aria-label="Export as Markdown" href={`/api/documents/${document.id}/export`} onClick={() => void flush()}><Icon name="download" /> <span>Export</span></a>
          {document.role === 'owner' && (
            <>
              <button className="icon ghost danger" title="Delete document" aria-label="Delete document" onClick={remove}><Icon name="trash" /></button>
              <button className="primary share" onClick={() => setSharing(true)}><Icon name="users" /> Share</button>
            </>
          )}
        </div>
        {canEdit && editor && <Toolbar editor={editor} />}
      </div>

      <div className="workspace">
        <nav
          className={`outline ${outlineOpen ? 'open' : ''}`}
          aria-label="Document outline"
          onClick={(e) => (e.target as HTMLElement).closest('button') && setOutlineOpen(false)}
        >
          <h2>Outline</h2>
          {editor && <Outline editor={editor} />}
        </nav>
        <div className="column">
          {document.role !== 'owner' && (
            <p className="notice">Shared by {document.ownerName}. You can {canEdit ? 'edit' : 'only view'} this document.</p>
          )}
          {failure && <p className="banner" role="alert">{failure}</p>}
          {state === 'error' && (
            <div className="banner" role="alert">
              {error} <button onClick={() => void flush()}>Retry</button>
            </div>
          )}
          {state === 'conflict' && (
            <div className="banner" role="alert">
              {error}.
              <button onClick={() => window.location.reload()}>Load theirs (discard mine)</button>
              <button onClick={() => run(() => overwrite({ title: title.trim() || undefined, content: editor!.getJSON() }))}>
                Keep mine (overwrite)
              </button>
            </div>
          )}
          <div className="sheet">
            <EditorContent editor={editor} />
          </div>
          {editor && <WordCount editor={editor} />}
        </div>
      </div>
      {sharing && <ShareDialog documentId={document.id} onClose={() => setSharing(false)} />}
    </main>
  );
}
