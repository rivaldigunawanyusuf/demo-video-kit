import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

export interface SubtitleCue {
  text: string;
  start: number;
  end: number;
}

/**
 * Returns the active Whisper-aligned verbatim cue for the current frame.
 * Returns opacity 0 when between cues so subtitles never linger or lead audio.
 */
export function useActiveCue(cues: SubtitleCue[]): { text: string; opacity: number } {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const active = cues.find((c) => t >= c.start && t <= c.end);
  if (!active) return { text: '', opacity: 0 };
  const fadeIn = interpolate(t, [active.start, active.start + 0.08], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(t, [active.end - 0.08, active.end], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return { text: active.text, opacity: Math.min(fadeIn, fadeOut) };
}
