'use client';
import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useState } from 'react';
import type { Version, VersionSummary } from '@/lib/collaboration';
import { extensions } from '@/lib/extensions';
import { api } from './api';
import { SidePanel } from './SidePanel';
import { when } from './time';

type Props = { documentId: string; canRestore: boolean; flush: () => Promise<void>; hasUnsaved: () => boolean; onClose: () => void };

function Preview({ version }: { version: Version }) {
  const editor = useEditor({ extensions, content: version.content, editable: false, immediatelyRender: false, editorProps: { attributes: { class: 'preview-text' } } });
  return <EditorContent editor={editor} />;
}

export function HistoryPanel({ documentId, canRestore, flush, hasUnsaved, onClose }: Props) {
  const url = `/api/documents/${documentId}/versions`;
  const [versions, setVersions] = useState<VersionSummary[] | null>(null);
  const [preview, setPreview] = useState<Version | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let open = true;
    const load = () => api<VersionSummary[]>(url).then((list) => open && setVersions(list));
    // Save pending typing first so history is up to date, then keep the list current.
    flush().then(load).catch((e) => open && setError(e.message));
    const timer = setInterval(() => load().catch(() => {}), 5000);
    return () => {
      open = false;
      clearInterval(timer);
    };
  }, [url, flush]);

  async function show(id: number) {
    setError('');
    try {
      setPreview(await api<Version>(`${url}?version=${id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function restore(version: Version) {
    if (!window.confirm(`Restore the version from ${when(version.savedAt)}? The current text is kept in history.`)) return;
    setBusy(true);
    setError('');
    try {
      await flush();
      // Restoring reloads the page, which would throw away anything still unsaved.
      if (hasUnsaved()) throw new Error('Your latest changes are not saved yet. Fix that first, then restore.');
      await api(url, { method: 'POST', body: JSON.stringify({ versionId: version.id }) });
      window.location.reload();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <SidePanel title="Version history" onClose={onClose}>
      {error && <p className="error" role="alert">{error}</p>}
      {preview ? (
        <>
          <div className="entry-actions">
            <button onClick={() => setPreview(null)}>All versions</button>
            {canRestore && <button className="primary" disabled={busy} onClick={() => restore(preview)}>{busy ? 'Restoring…' : 'Restore'}</button>}
          </div>
          <h3>{preview.title}</h3>
          <p className="muted small">{preview.authorName} · {when(preview.savedAt)}</p>
          <Preview key={preview.id} version={preview} />
        </>
      ) : (
        <>
          <p className="muted small">An earlier copy is kept when another person takes over, and at most once a minute while one person types.</p>
          {versions === null && !error && <p className="muted">Loading…</p>}
          {versions?.length === 0 && <p className="muted">No earlier versions yet.</p>}
          {versions?.map((version) => (
            <button key={version.id} className="version" onClick={() => show(version.id)}>
              <strong>{when(version.savedAt)}</strong>
              <small>{version.authorName}</small>
            </button>
          ))}
        </>
      )}
    </SidePanel>
  );
}
