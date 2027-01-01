/** Ajaia Docs mark: a page with a folded corner that carries an "A". */
export function Logo({ size = 34, inverse = false }: { size?: number; inverse?: boolean }) {
  const page = inverse ? '#e0e7ff' : '#4f46e5';
  const ink = inverse ? '#4f46e5' : '#e0e7ff';
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M7 2h13l10 10v13a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z" fill={page} />
      <path d="M20 2l10 10h-7a3 3 0 0 1-3-3z" fill={ink} opacity=".45" />
      <path d="M9 24l6-14h2l6 14M11.8 19h8.4" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className="brand">
      <Logo inverse={inverse} />
      <span>
        Ajaia <em>Docs</em>
      </span>
    </span>
  );
}
