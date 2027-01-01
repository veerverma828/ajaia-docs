'use client';
import { useState } from 'react';
import type { User } from '@/lib/documents';
import { api } from './api';
import { Avatar } from './Avatar';
import { Brand } from './Logo';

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

      {/* Decorative preview of the editor. */}
      <section className="showcase" aria-hidden="true">
        <div className="mock">
          <div className="mock-bar"><b>B</b><i>I</i><u>U</u><span>H1</span><span>H2</span><span className="mock-saved">Saved</span></div>
          <h2>Launch plan</h2>
          <p>One shared page for goals, owners and dates.</p>
          <h3>This week</h3>
          <ul>
            <li>Finalise the <strong>scope</strong></li>
            <li>Review copy with <em>design</em></li>
            <li><u>Ship</u> the first build</li>
          </ul>
        </div>
        <div className="chip chip-a"><Avatar name="Bob Singh" /> Bob can edit</div>
        <div className="chip chip-b"><Avatar name="Carol Diaz" /> Carol can view</div>
      </section>
    </main>
  );
}
