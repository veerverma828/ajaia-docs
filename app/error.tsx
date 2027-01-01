'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="message">
      <h1>Something went wrong</h1>
      <p>The page could not load. The database may be waking up.</p>
      <button className="primary" onClick={reset}>Try again</button>
    </main>
  );
}
