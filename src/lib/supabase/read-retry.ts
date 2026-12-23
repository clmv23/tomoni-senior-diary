/** How long each try may take. The last one is longer, for slow but working connections. */
const TRY_LIMITS_MS = [3000, 3000, 8000];
const PAUSE_MS = 300;
const BUSY = [503, 520];

/** Reading twice is harmless. Saving twice is not, so everything else gets one try. */
function isRead(url: string, method = "GET") {
  if (/^(get|head)$/i.test(method)) return true;
  // Private links are requested with POST, but nothing is saved.
  return /^post$/i.test(method) && new URL(url).pathname.startsWith("/storage/v1/object/sign/");
}

/**
 * Some connections never answer. For reads, this stops waiting and tries again.
 * It replaces the retry inside supabase-js, which has no time limit (see `db.retry: false`).
 */
export function withReadRetry(send: typeof fetch, limits = TRY_LIMITS_MS): typeof fetch {
  return async (input, init) => {
    if (input instanceof Request || !isRead(String(input), init?.method)) return send(input, init);

    for (let attempt = 0; ; attempt++) {
      const last = attempt >= limits.length - 1;
      const limit = AbortSignal.timeout(limits[attempt]);
      const signal = init?.signal ? AbortSignal.any([init.signal, limit]) : limit;
      try {
        const response = await send(input, { ...init, signal });
        // Read it all here, so the limit also covers an answer that stops halfway.
        const body = await response.arrayBuffer();
        if (last || !BUSY.includes(response.status)) {
          return new Response(body.byteLength ? body : null, response);
        }
      } catch (error) {
        if (last || init?.signal?.aborted) throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  };
}

/** Shared by the server and browser clients. */
export const readRetryOptions = {
  global: { fetch: withReadRetry((input, init) => fetch(input, init)) },
  db: { retry: false },
};
