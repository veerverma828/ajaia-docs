'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api';

export type SaveState = 'saved' | 'unsaved' | 'saving' | 'error' | 'conflict';
type Changes = { title?: string; content?: unknown };

const DELAY_MS = 800;

/**
 * Debounced autosave. Only one request is in flight at a time, so each save is based on the
 * version returned by the previous one. A 409 stops saving until the user chooses what to keep.
 */
export function useAutosave(documentId: string, initialVersion: number) {
  const url = `/api/documents/${documentId}`;
  const [state, setState] = useState<SaveState>('saved');
  const [error, setError] = useState('');
  const version = useRef(initialVersion);
  const pending = useRef<Changes>({});
  const running = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const blocked = useRef(false);

  const dirty = () => Object.keys(pending.current).length > 0;

  const flush = useCallback((): Promise<void> => {
    clearTimeout(timer.current);
    if (running.current) return running.current;
    if (blocked.current || !dirty()) return Promise.resolve();

    running.current = (async () => {
      while (dirty() && !blocked.current) {
        const changes = pending.current;
        pending.current = {};
        setState('saving');
        try {
          const result = await api<{ version: number }>(url, {
            method: 'PATCH',
            body: JSON.stringify({ ...changes, version: version.current }),
          });
          version.current = result.version;
          setError('');
          setState(dirty() ? 'unsaved' : 'saved');
        } catch (e) {
          pending.current = { ...changes, ...pending.current };
          const conflict = e instanceof ApiError && e.status === 409;
          blocked.current = conflict;
          setError((e as Error).message);
          setState(conflict ? 'conflict' : 'error');
          break;
        }
      }
      running.current = null;
    })();
    return running.current;
  }, [url]);

  /** True while something typed here has not reached the server. */
  const hasUnsaved = useCallback(() => dirty(), []);

  const change = useCallback(
    (changes: Changes) => {
      Object.assign(pending.current, changes);
      if (blocked.current) return;
      setState('unsaved');
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, DELAY_MS);
    },
    [flush],
  );

  /** After a conflict: keep this user's text and save it over the newer version. */
  const overwrite = useCallback(
    async (latest: Changes) => {
      const current = await api<{ version: number }>(url);
      version.current = current.version;
      blocked.current = false;
      Object.assign(pending.current, latest);
      await flush();
    },
    [flush, url],
  );

  /** Moves to a newer server version, but never while there are local edits. */
  const adopt = useCallback((latest: number) => {
    if (latest <= version.current || dirty() || running.current) return false;
    version.current = latest;
    return true;
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty() || running.current) event.preventDefault();
    };
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void flush();
      }
    };
    window.addEventListener('beforeunload', warn);
    window.addEventListener('keydown', shortcut);
    return () => {
      window.removeEventListener('beforeunload', warn);
      window.removeEventListener('keydown', shortcut);
      void flush(); // Save anything pending when navigating away inside the app.
    };
  }, [flush]);

  return { state, error, change, flush, hasUnsaved, overwrite, adopt };
}
