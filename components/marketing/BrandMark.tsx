import Link from 'next/link';

export function Brand() {
  return (
    <Link href="/" className="kw-brand" aria-label="MapKwetu home">
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <path d="m5 10 9-4 9 4 8-4v23l-8 3-9-4-9 4z" fill="currentColor" />
        <path d="M14 7v20M23 10v21" stroke="var(--mk-bg)" strokeWidth="1.5" />
        <circle cx="23" cy="15" r="5" fill="var(--mk-accent-strong)" />
        <circle cx="23" cy="15" r="2" fill="var(--mk-on-accent)" />
      </svg>
      <span>Map<span className="kw-brand-soft">Kwetu</span><span className="kw-brand-period">.</span></span>
    </Link>
  );
}
