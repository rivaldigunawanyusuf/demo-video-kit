import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

export interface ChapterStingerProps {
  logoFile?: string;
  chapterNumber?: string;
  chapterTitle?: string;
  accentColor?: string;
}

const FONT_STACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Helvetica Neue", sans-serif';
const MONO_STACK = 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace';

export const ChapterStinger: React.FC<ChapterStingerProps> = ({
  logoFile = '',
  chapterNumber = '01',
  chapterTitle = 'CORE WORKFLOW LIVE',
  accentColor = '#2563EB',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const barIn = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });
  const textIn = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 15, stiffness: 140 } });
  const outFade = interpolate(frame, [22, 30], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const tickColor = 'rgba(148,163,184,0.22)';

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(circle at 50% 45%, #0F2347 0%, #080D18 72%)',
        fontFamily: FONT_STACK,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: outFade,
        overflow: 'hidden',
      }}
    >
      <div style={{ position: 'absolute', top: 64, left: 64, width: 24, height: 24, borderTop: `1.5px solid ${tickColor}`, borderLeft: `1.5px solid ${tickColor}` }} />
      <div style={{ position: 'absolute', top: 64, right: 64, width: 24, height: 24, borderTop: `1.5px solid ${tickColor}`, borderRight: `1.5px solid ${tickColor}` }} />
      <div style={{ position: 'absolute', bottom: 64, left: 64, width: 24, height: 24, borderBottom: `1.5px solid ${tickColor}`, borderLeft: `1.5px solid ${tickColor}` }} />
      <div style={{ position: 'absolute', bottom: 64, right: 64, width: 24, height: 24, borderBottom: `1.5px solid ${tickColor}`, borderRight: `1.5px solid ${tickColor}` }} />
      <div
        style={{
          position: 'absolute',
          width: 420,
          height: 1800,
          background: `linear-gradient(90deg, transparent, ${accentColor}38, transparent)`,
          transform: `translateX(${interpolate(frame, [0, 30], [-1200, 1200])}px) rotate(22deg)`,
        }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 24, transform: `scale(${interpolate(barIn, [0, 1], [0.86, 1])})`, marginBottom: 26 }}>
        {logoFile && (
          <>
            <Img src={staticFile(logoFile)} style={{ width: 76, height: 76, borderRadius: 16 }} />
            <div style={{ width: 1, height: 56, backgroundColor: 'rgba(255,255,255,0.22)' }} />
          </>
        )}
        <div style={{ fontFamily: MONO_STACK, color: accentColor, fontSize: 56, fontWeight: 800, letterSpacing: '0.04em', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
          {chapterNumber}
        </div>
      </div>
      <h2
        style={{
          fontSize: 60,
          fontWeight: 800,
          color: '#FFFFFF',
          margin: 0,
          letterSpacing: '0.04em',
          textAlign: 'center',
          paddingInline: 80,
          opacity: textIn,
          transform: `translateY(${interpolate(textIn, [0, 1], [24, 0])}px)`,
        }}
      >
        {chapterTitle}
      </h2>
      <div
        style={{
          marginTop: 30,
          height: 2,
          width: interpolate(barIn, [0, 1], [0, 420]),
          background: `linear-gradient(90deg, transparent, ${accentColor}, #E2E8F0, transparent)`,
        }}
      />
    </AbsoluteFill>
  );
};
