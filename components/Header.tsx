'use client';
import Link from 'next/link';
import type { User } from '@/lib/documents';
import { api } from './api';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Brand } from './Logo';

export function Header({ user }: { user: User }) {
  async function switchUser() {
    await api('/api/session', { method: 'DELETE' });
    window.location.href = '/';
  }
  return (
    <header className="header">
      <Link href="/" className="home" aria-label="Ajaia Docs home">
        <Brand />
      </Link>
      <div className="account">
        <Avatar name={user.name} />
        <div className="who">
          <strong>{user.name}</strong>
          <span>{user.email}</span>
        </div>
        <button className="ghost" onClick={switchUser}><Icon name="logout" /> Switch user</button>
      </div>
    </header>
  );
}
