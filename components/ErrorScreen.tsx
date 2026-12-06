'use client';

import { useEffect, useState } from 'react';
import { reloadOnceForStaleDeploy } from '@/lib/recoverFromError';

/** Shared fallback for app/error.tsx and app/global-error.tsx. */
export default function ErrorScreen({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [reloading, setReloading] = useState(false);

  useEffect(() => {
    console.error('[MapKwetu] page crashed', error);
    if (reloadOnceForStaleDeploy(error)) setReloading(true);
  }, [error]);

  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 16, background: '#141612', color: '#e7ead9', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ maxWidth: 520, textAlign: 'center' }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>
          {reloading ? 'Loading the latest version…' : 'Something went wrong loading this page'}
        </h1>
        {!reloading && (
          <>
            <p style={{ fontSize: 14, opacity: 0.75, marginBottom: 16 }}>
              Reloading usually fixes it. If it keeps happening, send us the message below.
            </p>
            <pre style={{ fontSize: 12, textAlign: 'left', whiteSpace: 'pre-wrap', wordBreak: 'break-word', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: 12, marginBottom: 16 }}>
              {error.message || String(error)}
              {error.digest ? `\n(digest ${error.digest})` : ''}
            </pre>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              <button type="button" onClick={() => window.location.reload()} style={{ padding: '8px 16px', borderRadius: 999, background: '#a3e635', color: '#141612', fontWeight: 600, border: 0, cursor: 'pointer' }}>
                Reload
              </button>
              <button type="button" onClick={reset} style={{ padding: '8px 16px', borderRadius: 999, background: 'transparent', color: '#e7ead9', border: '1px solid rgba(255,255,255,0.2)', cursor: 'pointer' }}>
                Try again
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
