'use client';
import { useState } from 'react';
import type { User } from '@/lib/documents';
import { api } from './api';

export function UserPicker({ users }: { users: User[] }) {
  const [error, setError] = useState('');
  async function signIn(userId: string) {
    try {
      await api('/api/session', { method: 'POST', body: JSON.stringify({ userId }) });
      window.location.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <main className="picker">
      <h1>Ajaia Docs</h1>
      <p>Demo sign-in: pick a test user. No password needed.</p>
      {users.map((user) => (
        <button key={user.id} className="card" onClick={() => signIn(user.id)}>
          <strong>{user.name}</strong>
          <span>{user.email}</span>
        </button>
      ))}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}
