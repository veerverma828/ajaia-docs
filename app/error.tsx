'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="page">
      <h2>Something went wrong</h2>
      <p>The page could not load. The database may be waking up.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
