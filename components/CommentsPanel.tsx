'use client';
import { useEditorState, type Editor } from '@tiptap/react';
import { useEffect, useState } from 'react';
import type { Comment } from '@/lib/collaboration';
import { api } from './api';
import { Avatar } from './Avatar';
import { SidePanel } from './SidePanel';
import { when } from './time';

type Props = { documentId: string; editor: Editor; userId: string; role: 'owner' | 'editor' | 'viewer'; onClose: () => void };

export function CommentsPanel({ documentId, editor, userId, role, onClose }: Props) {
  const url = `/api/documents/${documentId}/comments`;
  const canComment = role !== 'viewer';
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const selected = useEditorState({
    editor,
    selector: ({ editor }) => {
      const { from, to } = editor.state.selection;
      return editor.state.doc.textBetween(from, to, ' ').trim().slice(0, 300);
    },
  });

  useEffect(() => {
    const load = () => api<Comment[]>(url).then(setComments, (e) => setError(e.message));
    void load();
    const timer = setInterval(load, 5000); // Show other people's comments as they arrive.
    return () => clearInterval(timer);
  }, [url]);

  async function change(method: 'POST' | 'PATCH' | 'DELETE', data: object) {
    setError('');
    setBusy(true);
    try {
      setComments(await api<Comment[]>(url, { method, body: JSON.stringify(data) }));
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <SidePanel title="Comments" onClose={onClose}>
      {canComment ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await change('POST', { body: text, quote: selected })) setText('');
          }}
        >
          {selected ? <blockquote>{selected}</blockquote> : <p className="muted small">Select text in the document to quote it.</p>}
          <textarea required maxLength={2000} rows={3} placeholder="Add a comment" aria-label="Comment" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="primary send" disabled={busy || !text.trim()}>Comment</button>
        </form>
      ) : (
        <p className="muted small">You can read comments. Editors and the owner can add them.</p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {comments === null && !error && <p className="muted">Loading…</p>}
      {comments?.length === 0 && <p className="quiet">No comments yet.{canComment && <><br />Start the conversation.</>}</p>}
      {comments?.map((comment) => (
        <article key={comment.id} className={comment.resolved ? 'entry resolved' : 'entry'}>
          <div className="entry-head">
            <Avatar name={comment.authorName} />
            <span>
              <strong>{comment.authorName}</strong>
              <small>{when(comment.createdAt)}{comment.resolved && ' · Resolved'}</small>
            </span>
          </div>
          {comment.quote && <blockquote>{comment.quote}</blockquote>}
          <p>{comment.body}</p>
          {canComment && (
            <div className="entry-actions">
              <button disabled={busy} onClick={() => change('PATCH', { commentId: comment.id, resolved: !comment.resolved })}>
                {comment.resolved ? 'Reopen' : 'Resolve'}
              </button>
              {(role === 'owner' || comment.authorId === userId) && (
                <button className="danger" disabled={busy} onClick={() => change('DELETE', { commentId: comment.id })}>Delete</button>
              )}
            </div>
          )}
        </article>
      ))}
    </SidePanel>
  );
}
