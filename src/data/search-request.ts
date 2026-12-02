export type SearchRequest = { query: string };

/**
 * Route params carry a display label plus an optional free-text query.
 * The label is never sent to the API. `genre` is kept as a fallback so old
 * deep links keep working after the move to SoundCloud.
 */
export function searchParamsToRequest(p: { label?: string; genre?: string; query?: string }): SearchRequest {
  return { query: (p.query ?? p.genre ?? '').trim() };
}
