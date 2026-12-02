export type Track = {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  plays: number;
  genre: string;
  artwork?: string;
  /** Full public page URL. */
  permalink: string;
  /** SNIP tracks only expose a ~30 s preview stream. */
  preview?: boolean;
  /** Data source marker. Legacy Audius entries are dropped on load. */
  source: 'soundcloud';
};

export type RawTranscoding = {
  url: string;
  preset?: string;
  format?: { protocol?: 'progressive' | 'hls'; mime_type?: string };
};

export type RawSoundCloudTrack = {
  id: number;
  title?: string;
  duration?: number;
  full_duration?: number;
  playback_count?: number;
  streamable?: boolean;
  policy?: 'ALLOW' | 'SNIP' | 'DENY' | 'BLOCK';
  genre?: string;
  permalink_url?: string;
  artwork_url?: string | null;
  user?: { username?: string; permalink_url?: string; avatar_url?: string | null };
  media?: { transcodings?: RawTranscoding[] };
};
