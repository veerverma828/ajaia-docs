'use client';
import { useEffect, type ReactNode } from 'react';

export function SidePanel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);

  return (
    <aside className="panel" aria-label={title}>
      <header>
        <h2>{title}</h2>
        <button className="ghost" onClick={onClose}>Close</button>
      </header>
      <div className="panel-body">{children}</div>
    </aside>
  );
}
