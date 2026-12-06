// Audio quality levels, lowest to highest. 320 kbps is the "very high" level (like Spotify's).
export const QUALITY_LADDER = ['32k', '64k', '128k', '192k', '320k'] as const;
export type StreamQuality = (typeof QUALITY_LADDER)[number];

/**
 * The file to play for a wanted quality: that one if the song has it, otherwise the nearest lower one
 * (older songs have no 320 kbps file), otherwise the nearest higher one.
 */
export function bestFileFor(fileUrls: Partial<Record<string, string>> | undefined, wanted: string): string | undefined {
  if (!fileUrls) return undefined;
  const i = Math.max(0, QUALITY_LADDER.indexOf(wanted as StreamQuality));
  for (let j = i; j >= 0; j--) if (fileUrls[QUALITY_LADDER[j]]) return fileUrls[QUALITY_LADDER[j]];
  for (let j = i + 1; j < QUALITY_LADDER.length; j++) if (fileUrls[QUALITY_LADDER[j]]) return fileUrls[QUALITY_LADDER[j]];
  return undefined;
}
