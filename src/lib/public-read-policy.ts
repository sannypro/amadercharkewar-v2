/** Public reads only; writes and private dashboard queries retain their own policies. */
export const PUBLIC_READ_TIMEOUT_MS = 8_000;
export const publicReadOptions = {
  staleTime: 30_000,
  retry: 1,
  retryDelay: 1_000,
  networkMode: 'always' as const,
};

export function publicReadSignal(signal: AbortSignal): AbortSignal {
  return AbortSignal.any([signal, AbortSignal.timeout(PUBLIC_READ_TIMEOUT_MS)]);
}

/** A synchronous lock prevents simultaneous submit events before React updates busy state. */
export function createSubmissionLock() {
  let locked = false;
  return {
    acquire() { if (locked) return false; locked = true; return true; },
    release() { locked = false; },
  };
}