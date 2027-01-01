'use client';
import { useEffect, useRef, useState } from 'react';
import type { Presence } from '@/lib/collaboration';
import { api } from './api';

const EVERY_MS = 5000;

/** Polls instead of holding a socket open, which suits serverless hosting. */
export function usePresence(documentId: string, editing: () => boolean) {
  const [others, setOthers] = useState<Presence[]>([]);
  const isEditing = useRef(editing);
  isEditing.current = editing;

  useEffect(() => {
    const beat = () => {
      if (window.document.hidden) return; // A background tab is not "here".
      api<Presence[]>(`/api/documents/${documentId}/presence`, {
        method: 'POST',
        body: JSON.stringify({ editing: isEditing.current() }),
      }).then(setOthers, () => {});
    };
    beat();
    const timer = setInterval(beat, EVERY_MS);
    window.document.addEventListener('visibilitychange', beat);
    return () => {
      clearInterval(timer);
      window.document.removeEventListener('visibilitychange', beat);
    };
  }, [documentId]);

  return others;
}
