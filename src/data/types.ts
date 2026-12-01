export type Track = {
  id: string;
  title: string;
  artist: string;
  durationSec: number;
  plays: number;
  genre: string;
  artwork?: string;
  permalink: string;
  streamUrl: string;
};

export type RawAudiusTrack = {
  id: string;
  title?: string;
  user?: { name?: string };
  duration?: number;
  play_count?: number;
  genre?: string;
  artwork?: { '480x480'?: string; '150x150'?: string };
  permalink?: string;
  is_streamable?: boolean;
};
