'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { DocumentSummary } from '@/lib/documents';
import { api } from './api';

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' });

function DocumentList({ title, documents, empty }: { title: string; documents: DocumentSummary[]; empty: string }) {
  return (
    <section>
      <h2>{title}</h2>
      {documents.length === 0 && <p className="muted">{empty}</p>}
      <ul className="documents">
        {documents.map((doc) => (
          <li key={doc.id}>
            <Link href={`/docs/${doc.id}`} className="card">
              <strong>{doc.title}</strong>
              <span>
                <em className={`badge ${doc.role}`}>{doc.role === 'owner' ? 'Owner' : `Shared · ${doc.role}`}</em>
                {doc.role !== 'owner' && ` by ${doc.ownerName} ·`} Updated {date.format(new Date(doc.updatedAt))} UTC
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Dashboard({ documents }: { documents: DocumentSummary[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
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
    if (!file) return;
    const form = new FormData();
    form.set('file', file);
    void open('import', '/api/import', { method: 'POST', body: form });
    fileInput.current!.value = '';
  }

  return (
    <main className="page">
      <div className="actions">
        <button className="primary" disabled={!!busy} onClick={() => open('new', '/api/documents', { method: 'POST' })}>
          {busy === 'new' ? 'Creating…' : 'New document'}
        </button>
        <button disabled={!!busy} onClick={() => fileInput.current?.click()}>
          {busy === 'import' ? 'Importing…' : 'Import file'}
        </button>
        <input ref={fileInput} type="file" accept=".txt,.md,.docx" hidden onChange={(e) => importFile(e.target.files?.[0])} />
        <span className="muted">Import supports .txt, .md and .docx, up to 2 MB.</span>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <DocumentList title="My documents" documents={documents.filter((d) => d.role === 'owner')} empty="No documents yet. Create one or import a file." />
      <DocumentList title="Shared with me" documents={documents.filter((d) => d.role !== 'owner')} empty="Nothing has been shared with you yet." />
    </main>
  );
}
