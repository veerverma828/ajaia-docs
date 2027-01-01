import { Brand } from '@/components/Logo';

// Shaped like the editor, so opening a document does not flash a different layout.
export default function Loading() {
  return (
    <main className="loading" aria-busy="true" aria-label="Opening document">
      <header className="header"><Brand /></header>
      <div className="loading-bar"><i /></div>
      <div className="loading-page">
        <i /><i /><i /><i />
      </div>
    </main>
  );
}
