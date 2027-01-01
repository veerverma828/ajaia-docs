'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { DocumentSummary } from '@/lib/documents';
import { api } from './api';
import { Icon, type IconName } from './Icon';

type Filter = 'all' | 'mine' | 'shared';
const FILTERS: { id: Filter; label: string; short: string; icon: IconName }[] = [
  { id: 'all', label: 'All documents', short: 'All', icon: 'grid' },
  { id: 'mine', label: 'My documents', short: 'Mine', icon: 'user' },
  { id: 'shared', label: 'Shared with me', short: 'Shared', icon: 'users' },
];
const matches = (doc: DocumentSummary, filter: Filter) => filter === 'all' || (filter === 'mine') === (doc.role === 'owner');

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });
function ago(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h ago`;
  return date.format(new Date(iso));
}

export function Dashboard({ documents, name }: { documents: DocumentSummary[]; name: string }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => router.refresh(), [router]); // Avoid showing a cached list after Back.

  async function open(label: string, url: string, init: RequestInit) {
    setBusy(label);
    setError('');
    try {
      const doc = await api<{ id: string }>(url, init);
      router.push(`/docs/${doc.id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy('');
    }
  }

  function importFile(file: File | undefined) {
    if (!file || busy) return;
    const form = new FormData();
    form.set('file', file);
    void open('import', '/api/import', { method: 'POST', body: form });
    fileInput.current!.value = '';
  }

  async function remove(doc: DocumentSummary) {
    if (!window.confirm(`Delete "${doc.title}"? This cannot be undone.`)) return;
    setError('');
    try {
      await api(`/api/documents/${doc.id}`, { method: 'DELETE' });
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    importFile(event.dataTransfer.files[0]);
  }

  const term = search.trim().toLowerCase();
  const visible = documents.filter((d) => matches(d, filter) && `${d.title}\n${d.preview}`.toLowerCase().includes(term));

  return (
    <main
      className="shell"
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDragging(false)}
      onDrop={drop}
    >
      <aside className="sidebar">
        <button className="primary big" disabled={!!busy} onClick={() => open('new', '/api/documents', { method: 'POST' })}>
          <Icon name="plus" /> {busy === 'new' ? 'Creating…' : 'New document'}
        </button>
        <nav aria-label="Filter documents">
          {FILTERS.map((item) => (
            <button key={item.id} aria-current={filter === item.id} onClick={() => setFilter(item.id)}>
              <Icon name={item.icon} />
              <b className="long">{item.label}</b>
              <b className="short">{item.short}</b>
              <span>{documents.filter((d) => matches(d, item.id)).length}</span>
            </button>
          ))}
        </nav>
        <button className="import-card" disabled={!!busy} onClick={() => fileInput.current?.click()}>
          <Icon name="upload" size={22} />
          <strong>{busy === 'import' ? 'Importing…' : 'Import a file'}</strong>
          <small>Click or drop .txt, .md or .docx, up to 2 MB</small>
        </button>
        <input ref={fileInput} type="file" accept=".txt,.md,.docx" hidden onChange={(e) => importFile(e.target.files?.[0])} />
      </aside>

      <section className="content">
        <div className="content-head">
          <div>
            <p className="label">Welcome back, {name.split(' ')[0]}</p>
            <h1>{FILTERS.find((f) => f.id === filter)!.label}</h1>
          </div>
          <div className="tools">
            <label className="search">
              <Icon name="search" />
              <input type="search" placeholder="Search by title or text" aria-label="Search documents" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <div className="segmented" role="group" aria-label="Layout">
              <button aria-pressed={layout === 'grid'} aria-label="Grid view" title="Grid view" onClick={() => setLayout('grid')}><Icon name="grid" /></button>
              <button aria-pressed={layout === 'list'} aria-label="List view" title="List view" onClick={() => setLayout('list')}><Icon name="bullets" /></button>
            </div>
          </div>
        </div>
        {error && <p className="banner" role="alert">{error}</p>}
        {visible.length === 0 ? (
          <div className="empty">
            <Icon name="doc" size={40} />
            <h2>{term ? 'No matches' : filter === 'shared' ? 'Nothing shared with you yet' : 'No documents yet'}</h2>
            <p className="muted">{term ? 'Try a different search.' : filter === 'shared' ? 'Documents others share with you show up here.' : 'Create a document or import a file to begin.'}</p>
          </div>
        ) : (
          <ul className={layout}>
            {visible.map((doc) => (
              <li key={doc.id}>
                <Link href={`/docs/${doc.id}`} className="tile">
                  <div className="thumb"><div className="page">{doc.preview || <span className="muted">Empty document</span>}</div></div>
                  <div className="meta">
                    <strong>{doc.title}</strong>
                    <span>
                      <em className={`badge ${doc.role}`}>{doc.role === 'owner' ? 'Owner' : doc.role === 'editor' ? 'Can edit' : 'View only'}</em>
                      {doc.role !== 'owner' && <span>{doc.ownerName}</span>}
                      <time suppressHydrationWarning>{ago(doc.updatedAt)}</time>
                    </span>
                  </div>
                </Link>
                {doc.role === 'owner' && (
                  <button className="tile-delete" title="Delete" aria-label={`Delete ${doc.title}`} onClick={() => remove(doc)}>
                    <Icon name="trash" size={16} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      {dragging && <div className="dropzone"><Icon name="upload" size={36} /> Drop to import</div>}
    </main>
  );
}
