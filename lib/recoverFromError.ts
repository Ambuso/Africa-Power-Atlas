/* After a new deploy, a tab that loaded the old version can request code
 * files that no longer exist ("ChunkLoadError"). One automatic reload picks
 * up the new version; the session flag stops a reload loop. */
const RELOAD_FLAG = 'mapkwetu-chunk-reload';

export function isStaleDeployError(error: unknown): boolean {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|error loading dynamically imported module/i.test(text);
}

/** Returns true when a reload was started. */
export function reloadOnceForStaleDeploy(error: unknown): boolean {
  if (typeof window === 'undefined' || !isStaleDeployError(error)) return false;
  try {
    if (sessionStorage.getItem(RELOAD_FLAG)) return false;
    sessionStorage.setItem(RELOAD_FLAG, '1');
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
