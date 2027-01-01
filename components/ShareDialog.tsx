'use client';
import { useEffect, useRef, useState } from 'react';
import type { Share } from '@/lib/documents';
import { api } from './api';

export function ShareDialog({ documentId, onClose }: { documentId: string; onClose: () => void }) {
  const url = `/api/documents/${documentId}/shares`;
  const [shares, setShares] = useState<Share[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Share['role']>('editor');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    api<Share[]>(url).then(setShares, (e) => setError(e.message));
  }, [url]);

  async function change(method: 'POST' | 'DELETE', data: object, done: string) {
    setError('');
    setMessage('');
    try {
      setShares(await api<Share[]>(url, { method, body: JSON.stringify(data) }));
      setMessage(done);
      setEmail('');
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose}>
      <h2>Share document</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void change('POST', { email, role }, `Shared with ${email.trim()}`);
        }}
      >
        <input type="email" required placeholder="bob@example.com" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value as Share['role'])}>
          <option value="editor">Can edit</option>
          <option value="viewer">Can view</option>
        </select>
        <button className="primary">Share</button>
      </form>
      <p className="muted">Test users: alice@example.com, bob@example.com, carol@example.com</p>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      <ul>
        {shares.length === 0 && <li className="muted">Only you have access.</li>}
        {shares.map((share) => (
          <li key={share.userId}>
            <span>{share.name} · {share.role === 'editor' ? 'can edit' : 'can view'}</span>
            <button onClick={() => change('DELETE', { userId: share.userId }, `Removed ${share.name}`)}>Remove</button>
          </li>
        ))}
      </ul>
      <button onClick={() => dialog.current?.close()}>Done</button>
    </dialog>
  );
}
