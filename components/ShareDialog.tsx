'use client';
import { useEffect, useRef, useState } from 'react';
import type { Share } from '@/lib/documents';
import { api } from './api';
import { Avatar } from './Avatar';

const DEMO = ['alice@example.com', 'bob@example.com', 'carol@example.com'];

export function ShareDialog({ documentId, ownerId, onClose }: { documentId: string; ownerId: string; onClose: () => void }) {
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
        <input type="email" required placeholder="name@example.com" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value as Share['role'])}>
          <option value="editor">Can edit</option>
          <option value="viewer">Can view</option>
        </select>
        <button className="primary">Share</button>
      </form>
      <div className="suggest">
        <span className="muted">Demo accounts</span>
        {DEMO.filter((demo) => !demo.startsWith(`${ownerId}@`)).map((demo) => (
          <button key={demo} type="button" onClick={() => setEmail(demo)}>{demo.split('@')[0]}</button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      <ul>
        {shares.length === 0 && <li className="muted">Only you have access.</li>}
        {shares.map((share) => (
          <li key={share.userId}>
            <span className="member">
              <Avatar name={share.name} />
              <span>
                <strong>{share.name}</strong>
                <small className="muted">{share.role === 'editor' ? 'Can edit' : 'Can view'}</small>
              </span>
            </span>
            <button className="ghost danger" onClick={() => change('DELETE', { userId: share.userId }, `Removed ${share.name}`)}>Remove</button>
          </li>
        ))}
      </ul>
      <button onClick={() => dialog.current?.close()}>Done</button>
    </dialog>
  );
}
