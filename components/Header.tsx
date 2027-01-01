'use client';
import Link from 'next/link';
import type { User } from '@/lib/documents';
import { api } from './api';

export function Header({ user }: { user: User }) {
  async function switchUser() {
    await api('/api/session', { method: 'DELETE' });
    window.location.href = '/';
  }
  return (
    <header className="header">
      <Link href="/" className="brand">Ajaia Docs</Link>
      <div>
        <span>{user.name}</span>
        <button onClick={switchUser}>Switch user</button>
      </div>
    </header>
  );
}
