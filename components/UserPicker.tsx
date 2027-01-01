'use client';
import { useState } from 'react';
import type { User } from '@/lib/documents';
import { api } from './api';
import { Avatar } from './Avatar';
import { Brand } from './Logo';
import { Showcase } from './Showcase';

export function UserPicker({ users }: { users: User[] }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  async function signIn(userId: string) {
    setBusy(userId);
    setError('');
    try {
      await api('/api/session', { method: 'POST', body: JSON.stringify({ userId }) });
      window.location.reload();
    } catch (e) {
      setError((e as Error).message);
      setBusy('');
    }
  }
  return (
    <main className="landing">
      <section className="signin">
        <Brand />
        <div>
          <h1>Your team’s writing, <mark>in one place.</mark></h1>
          <p className="lead">Draft, format and share documents. Changes save as you type.</p>
        </div>
        <div className="people">
          <p className="label">Continue as a demo user</p>
          {users.map((user) => (
            <button key={user.id} className="person" disabled={!!busy} onClick={() => signIn(user.id)}>
              <Avatar name={user.name} />
              <span>
                <strong>{user.name}</strong>
                <small>{user.email}</small>
              </span>
              <em>{busy === user.id ? 'Signing in…' : '→'}</em>
            </button>
          ))}
          {error && <p className="error" role="alert">{error}</p>}
        </div>
        <p className="muted small">No password needed. Switch user at any time to test sharing.</p>
      </section>

      <Showcase />
    </main>
  );
}
