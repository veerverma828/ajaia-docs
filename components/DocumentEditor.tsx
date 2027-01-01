'use client';
import { EditorContent, useEditor } from '@tiptap/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { DocumentDetail } from '@/lib/documents';
import { extensions } from '@/lib/extensions';
import { api } from './api';
import { Avatar } from './Avatar';
import { CommentsPanel } from './CommentsPanel';
import { HistoryPanel } from './HistoryPanel';
import { Icon } from './Icon';
import { Outline, WordCount } from './Outline';
import { ShareDialog } from './ShareDialog';
import { Toolbar } from './Toolbar';
import { useAutosave, type SaveState } from './useAutosave';
import { usePresence } from './usePresence';

const LABELS: Record<SaveState, string> = {
  saved: 'Saved',
  unsaved: 'Unsaved changes',
  saving: 'Saving…',
  error: 'Not saved',
  conflict: 'Not saved: newer version exists',
};

export function DocumentEditor({ document, userId }: { document: DocumentDetail; userId: string }) {
  const router = useRouter();
  const canEdit = document.role !== 'viewer';
  const [title, setTitle] = useState(document.title);
  const [sharing, setSharing] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false); // Small screens only.
  const [failure, setFailure] = useState('');
  const [panel, setPanel] = useState<'comments' | 'history' | null>(null);
  const closePanel = useCallback(() => setPanel(null), []);
  const lastTyped = useRef(0);
  const others = usePresence(document.id, () => Date.now() - lastTyped.current < 10000);
  const { state, error, change, flush, overwrite, adopt } = useAutosave(document.id, document.version);

  const editor = useEditor({
    extensions,
    content: document.content,
    editable: canEdit,
    immediatelyRender: false,
    editorProps: { attributes: { 'aria-label': 'Document body', class: 'prose' } },
    onUpdate: ({ editor }) => {
      lastTyped.current = Date.now();
      change({ content: editor.getJSON() });
    },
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

  // Menus close when you tap anywhere else.
  useEffect(() => {
    const close = (event: PointerEvent) =>
      window.document.querySelectorAll('details.menu[open]').forEach((menu) => {
        if (!menu.contains(event.target as Node)) menu.removeAttribute('open');
      });
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, []);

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
          <div className="heading">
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
          </div>
          <span className="spacer" />
          {others.length > 0 && (
            <ul className="presence" aria-label="Also here">
              {others.map((person) => (
                <li key={person.userId} className={person.editing ? 'typing' : ''} title={`${person.name} is ${person.editing ? 'editing' : 'viewing'}`}>
                  <Avatar name={person.name} />
                  <span>{person.name.split(' ')[0]} {person.editing ? 'editing' : 'viewing'}</span>
                </li>
              ))}
            </ul>
          )}
          <button className="icon outline-toggle desk" title="Outline" aria-label="Outline" aria-expanded={outlineOpen} onClick={() => setOutlineOpen(!outlineOpen)}>
            <Icon name="bullets" />
          </button>
          <button className="icon desk" title="Comments" aria-label="Comments" aria-pressed={panel === 'comments'} onClick={() => setPanel(panel === 'comments' ? null : 'comments')}>
            <Icon name="comment" />
          </button>
          <button className="icon desk" title="Version history" aria-label="Version history" aria-pressed={panel === 'history'} onClick={() => setPanel(panel === 'history' ? null : 'history')}>
            <Icon name="history" />
          </button>
          <details className="menu desk">
            <summary className="button" aria-label="Export"><Icon name="download" /> <span>Export</span></summary>
            <div onClick={(e) => e.currentTarget.parentElement!.removeAttribute('open')}>
              <a href={`/api/documents/${document.id}/export`} onClick={() => void flush()}>Markdown (.md)</a>
              <button onClick={() => window.print()}>PDF (print)</button>
            </div>
          </details>
          {document.role === 'owner' && (
            <>
              <button className="icon ghost danger desk" title="Delete document" aria-label="Delete document" onClick={remove}><Icon name="trash" /></button>
              <button className="primary share" aria-label="Share" onClick={() => setSharing(true)}><Icon name="users" /> <span>Share</span></button>
            </>
          )}
          {/* Phones: everything else lives behind one button. */}
          <details className="menu more">
            <summary className="button ghost icon" aria-label="More actions"><Icon name="more" /></summary>
            <div onClick={(e) => e.currentTarget.parentElement!.removeAttribute('open')}>
              <button onClick={() => setOutlineOpen(!outlineOpen)}><Icon name="bullets" /> Outline</button>
              <button onClick={() => setPanel('comments')}><Icon name="comment" /> Comments</button>
              <button onClick={() => setPanel('history')}><Icon name="history" /> Version history</button>
              <a href={`/api/documents/${document.id}/export`} onClick={() => void flush()}><Icon name="download" /> Download Markdown</a>
              <button onClick={() => window.print()}><Icon name="doc" /> Save as PDF</button>
              {document.role === 'owner' && (
                <button className="danger" onClick={remove}><Icon name="trash" /> Delete</button>
              )}
            </div>
          </details>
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
      {panel === 'comments' && editor && (
        <CommentsPanel documentId={document.id} editor={editor} userId={userId} role={document.role} onClose={closePanel} />
      )}
      {panel === 'history' && <HistoryPanel documentId={document.id} canRestore={canEdit} flush={flush} onClose={closePanel} />}
      {sharing && <ShareDialog documentId={document.id} onClose={() => setSharing(false)} />}
    </main>
  );
}
