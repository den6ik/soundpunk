export type SearchRequest = { query: string; genre: string };

/** Route params carry a display label plus an optional Audius genre/query. The label is never sent to the API. */
export function searchParamsToRequest(p: { label?: string; genre?: string; query?: string }): SearchRequest {
  return { query: p.query ?? '', genre: p.genre ?? '' };
}
