const PLAYBACK_ID = /^[A-Za-z0-9]+$/;

export function isPlaybackId(value: string | undefined): value is string {
  return Boolean(value && PLAYBACK_ID.test(value));
}

/** HLS playlist. Call this only for the clip that should load. */
export function muxStreamUrl(playbackId: string): string | null {
  if (!isPlaybackId(playbackId)) return null;
  return `https://stream.mux.com/${playbackId}.m3u8`;
}

export function muxPoster(playbackId: string, time = 1): string | null {
  if (!isPlaybackId(playbackId)) return null;
  const seconds = Number.isFinite(time) && time > 0 ? Math.min(time, 3600) : 1;
  return `https://image.mux.com/${playbackId}/thumbnail.webp?time=${seconds}&width=1280&fit_mode=preserve`;
}
