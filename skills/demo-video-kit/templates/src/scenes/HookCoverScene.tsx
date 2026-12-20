import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useActiveCue, type SubtitleCue } from './Subtitle';

export interface BrandConfig {
  name: string;
  tagline: string;
  descriptor: string;
  subtitle: string;
  logoFile?: string;
  hook: {
    eyebrow: string;
    headline: string;
    subhead: string;
    calloutCode: string;
    calloutTitle: string;
    calloutNote?: string;
    beat2TitleTop: string;
    beat2TitleAccent: string;
    card1Eyebrow: string;
    card1Title: string;
    card1Body: string;
    card2Eyebrow: string;
    card2Title: string;
    card2Body: string;
    metricEyebrow: string;
    metricNumber: number;
    metricLabel: string;
    metricSource: string;
    gaugeValue: number;
    gaugeRange: string;
    gaugeLabel: string;
    gaugeSource: string;
    specStrip: { label: string; value: string; flex?: number; mono?: boolean }[];
  };
}

interface HookCoverSceneProps {
  brand: BrandConfig;
  cues: SubtitleCue[];
  beats: number[];
  durationFrames: number;
}

const FONT_STACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Helvetica Neue", sans-serif';
const MONO_STACK = 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace';

function beatOpacity(frame: number, start: number, end: number, fade = 14): number {
  const fadeIn = interpolate(frame, [start, start + fade], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const fadeOut = interpolate(frame, [end - fade, end], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return Math.min(fadeIn, fadeOut);
}

const LogoMark: React.FC<{ logoFile?: string; size: number; radius: number }> = ({ logoFile, size, radius }) => {
  if (logoFile) {
    return (
      <Img
        src={staticFile(logoFile)}
        style={{ width: size, height: size, borderRadius: radius, boxShadow: '0 10px 28px rgba(12,102,228,0.45)', flexShrink: 0 }}
      />
    );
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: '#0C66E4',
        border: '1.5px solid #93C5FD',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none">
        <path d="M12 3L4 6.5V12c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6.5L12 3Z" stroke="#FFFFFF" strokeWidth="2" />
        <path d="M8.5 12.2L11 14.7L15.8 9.6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="square" />
      </svg>
    </div>
  );
};

export const HookCoverScene: React.FC<HookCoverSceneProps> = ({ brand, cues, beats, durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = Math.max(120, durationFrames);
  const b1End = beats[0] != null && beats[0] > 0 ? Math.round(beats[0] * fps) : Math.round(total * 0.28);
  const b2End = beats[1] != null && beats[1] > 0 ? Math.round(beats[1] * fps) : Math.round(total * 0.52);
  const b3End = beats[2] != null && beats[2] > 0 ? Math.round(beats[2] * fps) : Math.round(total * 0.78);
  const { text: captionText, opacity: captionOpacity } = useActiveCue(cues);

  // Beat 1 stays fully legible at frame 0 so the video thumbnail/cover is crisp.
  const b1Op = interpolate(frame, [b1End - 4, b1End + 10], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const b2Op = beatOpacity(frame, b1End - 8, b2End + 10, 14);
  const b3Op = beatOpacity(frame, b2End - 8, b3End + 10, 14);
  const b4Op = interpolate(frame, [b3End - 10, b3End + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const b1Settle = spring({ frame, fps, config: { damping: 18, stiffness: 110 } });
  const b2Local = Math.max(0, frame - (b1End - 8));
  const b2Card1 = spring({ frame: Math.max(0, b2Local - 6), fps, config: { damping: 15, stiffness: 120 } });
  const b2Card2 = spring({ frame: Math.max(0, b2Local - 20), fps, config: { damping: 15, stiffness: 120 } });
  const b2Draw = interpolate(b2Local, [8, 52], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const b3Local = Math.max(0, frame - (b2End - 8));
  const b3Spring = spring({ frame: b3Local, fps, config: { damping: 16, stiffness: 105 } });
  const countVal = Math.round(interpolate(b3Local, [10, 90], [0, brand.hook.metricNumber], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const gaugeVal = interpolate(b3Local, [18, 95], [0, brand.hook.gaugeValue], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const r = 112;
  const circ = 2 * Math.PI * r;

  const b4Local = Math.max(0, frame - (b3End - 10));
  const b4Shield = spring({ frame: b4Local, fps, config: { damping: 14, stiffness: 110 } });
  const b4Word = spring({ frame: Math.max(0, b4Local - 10), fps, config: { damping: 15, stiffness: 105 } });
  const gridOffset = (frame * 0.45) % 64;

  return (
    <AbsoluteFill style={{ backgroundColor: '#080D18', fontFamily: FONT_STACK, color: '#F8FAFC', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: -64,
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.045) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          transform: `translate(${-gridOffset}px, ${gridOffset * 0.35}px)`,
        }}
      />

      {b1Op > 0.01 && (
        <AbsoluteFill
          style={{
            opacity: b1Op,
            background: 'radial-gradient(circle at 76% 48%, rgba(12,102,228,0.22) 0%, rgba(8,13,24,0.96) 58%)',
          }}
        >
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: 112, display: 'flex', flexDirection: 'column', justifyContent: 'center', maxWidth: 980, paddingBottom: 56 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 28 }}>
              <LogoMark logoFile={brand.logoFile} size={64} radius={14} />
              <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-0.03em', color: '#FFFFFF', lineHeight: 1 }}>{brand.name}</div>
              <div style={{ width: 1, height: 42, backgroundColor: 'rgba(226,232,240,0.22)', marginInline: 4 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ fontSize: 17, fontWeight: 600, color: '#F1F5F9' }}>{brand.tagline}</div>
                <div style={{ fontFamily: MONO_STACK, fontSize: 13.5, color: '#93C5FD', whiteSpace: 'nowrap' }}>{brand.descriptor}</div>
              </div>
            </div>
            <div style={{ width: 680, height: 1, background: 'linear-gradient(90deg, rgba(96,165,250,0.55) 0%, rgba(226,232,240,0.12) 70%, transparent 100%)', marginBottom: 40 }} />
            <div style={{ transform: `translateY(${interpolate(b1Settle, [0, 1], [10, 0])}px)` }}>
              <div style={{ fontFamily: MONO_STACK, fontSize: 14, fontWeight: 600, letterSpacing: '0.16em', color: '#60A5FA', marginBottom: 16 }}>
                {brand.hook.eyebrow}
              </div>
              <div style={{ fontSize: 92, fontWeight: 800, lineHeight: 0.98, letterSpacing: '-0.04em', color: '#FFFFFF' }}>{brand.hook.headline}</div>
              <div style={{ fontSize: 36, fontWeight: 600, lineHeight: 1.2, letterSpacing: '-0.02em', color: '#CBD5E1', marginTop: 18, maxWidth: 820 }}>
                {brand.hook.subhead}
              </div>
              {/* Swiss Left-Spine Technical Callout (zero rounded capsule pill) */}
              <div
                style={{
                  position: 'relative',
                  display: 'inline-flex',
                  flexDirection: 'column',
                  gap: 6,
                  marginTop: 34,
                  padding: '16px 26px',
                  borderLeft: '4px solid #EF4444',
                  borderTop: '1px solid rgba(255,255,255,0.12)',
                  borderRight: '1px solid rgba(255,255,255,0.12)',
                  borderBottom: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '0 4px 4px 0',
                  backgroundColor: 'rgba(15, 23, 42, 0.78)',
                }}
              >
                <div style={{ position: 'absolute', top: -1, right: -1, width: 8, height: 8, borderTop: '2px solid rgba(239,68,68,0.65)', borderRight: '2px solid rgba(239,68,68,0.65)' }} />
                <div style={{ fontFamily: MONO_STACK, fontSize: 13, fontWeight: 600, letterSpacing: '0.12em', color: '#FCA5A5' }}>{brand.hook.calloutCode}</div>
                <div style={{ fontSize: 23, fontWeight: 700, color: '#FFFFFF' }}>{brand.hook.calloutTitle}</div>
                {brand.hook.calloutNote && (
                  <div style={{ fontSize: 15, color: '#CBD5E1', lineHeight: 1.35 }}>{brand.hook.calloutNote}</div>
                )}
              </div>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {b2Op > 0.01 && (
        <AbsoluteFill style={{ opacity: b2Op, background: 'radial-gradient(circle at 50% 45%, #111F3A 0%, #080D18 72%)', padding: '84px 112px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontFamily: MONO_STACK, fontSize: 15, letterSpacing: '0.18em', color: '#FCD34D', marginBottom: 18 }}>WHY IT BREAKS</div>
          <div style={{ fontSize: 58, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, color: '#FFFFFF', marginBottom: 56 }}>
            {brand.hook.beat2TitleTop}
            <br />
            <span style={{ color: '#FCA5A5' }}>{brand.hook.beat2TitleAccent}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 56 }}>
            <div style={{ flex: 1, borderRadius: 8, padding: '36px 40px', backgroundColor: 'rgba(15,23,42,0.78)', border: '1px solid rgba(226,232,240,0.14)', borderTop: '3px solid #EF4444', opacity: b2Card1, transform: `translateY(${interpolate(b2Card1, [0, 1], [32, 0])}px)` }}>
              <div style={{ fontFamily: MONO_STACK, fontSize: 13, letterSpacing: '0.12em', color: '#FCA5A5', marginBottom: 16 }}>{brand.hook.card1Eyebrow}</div>
              <div style={{ fontSize: 34, fontWeight: 700, color: '#FFFFFF' }}>{brand.hook.card1Title}</div>
              <div style={{ fontSize: 18, color: '#94A3B8', marginTop: 18 }}>{brand.hook.card1Body}</div>
            </div>
            <svg width="110" height="40" viewBox="0 0 110 40" style={{ flexShrink: 0 }}>
              <path d="M 4 20 L 100 20" stroke="#F59E0B" strokeWidth="3" strokeDasharray="10 8" strokeDashoffset={110 * (1 - b2Draw)} strokeLinecap="round" />
              <circle cx="102" cy="20" r="6" fill="#F59E0B" opacity={b2Draw} />
            </svg>
            <div style={{ flex: 1, borderRadius: 8, padding: '36px 40px', backgroundColor: 'rgba(15,23,42,0.78)', border: '1px solid rgba(226,232,240,0.14)', borderTop: '3px solid #F59E0B', opacity: b2Card2, transform: `translateY(${interpolate(b2Card2, [0, 1], [32, 0])}px)` }}>
              <div style={{ fontFamily: MONO_STACK, fontSize: 13, letterSpacing: '0.12em', color: '#FCD34D', marginBottom: 16 }}>{brand.hook.card2Eyebrow}</div>
              <div style={{ fontSize: 34, fontWeight: 700, color: '#FFFFFF' }}>{brand.hook.card2Title}</div>
              <div style={{ fontSize: 18, color: '#94A3B8', marginTop: 18 }}>{brand.hook.card2Body}</div>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {b3Op > 0.01 && (
        <AbsoluteFill style={{ opacity: b3Op, background: 'radial-gradient(circle at 50% 50%, #101E3A 0%, #080D18 78%)', padding: '84px 112px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontFamily: MONO_STACK, fontSize: 15, letterSpacing: '0.18em', color: '#A5B4FC', marginBottom: 20 }}>{brand.hook.metricEyebrow}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 84, opacity: b3Spring }}>
            <div style={{ flex: 1.15 }}>
              <div style={{ fontSize: 122, fontWeight: 800, lineHeight: 0.96, letterSpacing: '-0.045em', color: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}>
                {countVal.toLocaleString('en-US')}
              </div>
              <div style={{ fontSize: 30, fontWeight: 600, color: '#CBD5E1', marginTop: 18 }}>{brand.hook.metricLabel}</div>
              <div style={{ fontFamily: MONO_STACK, fontSize: 15, color: '#94A3B8', marginTop: 10 }}>{brand.hook.metricSource}</div>
            </div>
            <div style={{ flex: 0.85, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '38px 40px', borderRadius: 8, backgroundColor: 'rgba(15,23,42,0.82)', border: '1px solid rgba(226,232,240,0.16)', borderTop: '2px solid #60A5FA' }}>
              <div style={{ position: 'relative', width: 280, height: 280 }}>
                <svg width="280" height="280" viewBox="0 0 280 280" style={{ transform: 'rotate(-90deg)' }}>
                  <circle cx="140" cy="140" r={r} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="18" />
                  <circle cx="140" cy="140" r={r} fill="none" stroke="url(#kitGrad)" strokeWidth="18" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - gaugeVal / 100)} />
                  <defs>
                    <linearGradient id="kitGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#F59E0B" />
                      <stop offset="100%" stopColor="#EF4444" />
                    </linearGradient>
                  </defs>
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ fontSize: 54, fontWeight: 800, color: '#FCA5A5', fontVariantNumeric: 'tabular-nums' }}>{gaugeVal.toFixed(1)}%</div>
                  <div style={{ fontSize: 15, color: '#94A3B8', marginTop: 2 }}>({brand.hook.gaugeRange})</div>
                </div>
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#FFFFFF', marginTop: 18 }}>{brand.hook.gaugeLabel}</div>
              <div style={{ fontFamily: MONO_STACK, fontSize: 14, color: '#94A3B8', marginTop: 6 }}>{brand.hook.gaugeSource}</div>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {b4Op > 0.01 && (
        <AbsoluteFill style={{ opacity: b4Op, background: 'radial-gradient(circle at 50% 45%, #0D2958 0%, #080D18 72%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingBottom: 60 }}>
          <div style={{ transform: `scale(${interpolate(b4Shield, [0, 1], [0.75, 1])})`, marginBottom: 28 }}>
            <LogoMark logoFile={brand.logoFile} size={112} radius={24} />
          </div>
          <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: '-0.04em', color: '#FFFFFF', opacity: b4Word, transform: `translateY(${interpolate(b4Word, [0, 1], [24, 0])}px)` }}>
            {brand.name}
          </div>
          <div style={{ fontSize: 28, fontWeight: 500, color: '#CBD5E1', marginTop: 10, opacity: b4Word }}>{brand.subtitle}</div>
          {/* Architectural Hairline Spec Strip (zero rounded capsule pill, single-line URLs) */}
          <div style={{ position: 'relative', width: 1280, marginTop: 38, display: 'flex', borderTop: '1px solid rgba(226,232,240,0.20)', borderBottom: '1px solid rgba(226,232,240,0.20)', backgroundColor: 'rgba(8,13,24,0.56)', opacity: b4Word }}>
            <div style={{ position: 'absolute', top: -1, left: 0, width: 8, height: 8, borderTop: '2px solid #60A5FA', borderLeft: '2px solid #60A5FA' }} />
            <div style={{ position: 'absolute', bottom: -1, right: 0, width: 8, height: 8, borderBottom: '2px solid #60A5FA', borderRight: '2px solid #60A5FA' }} />
            {brand.hook.specStrip.map((item, idx) => (
              <div key={item.label} style={{ flex: item.flex ?? 1, padding: '16px 24px', textAlign: 'center', borderLeft: idx === 0 ? 'none' : '1px solid rgba(226,232,240,0.16)' }}>
                <div style={{ fontFamily: MONO_STACK, fontSize: 12, letterSpacing: '0.14em', color: '#93C5FD', marginBottom: 6 }}>{item.label}</div>
                <div style={{ fontFamily: item.mono ? MONO_STACK : FONT_STACK, fontSize: item.mono ? 15 : 19, fontWeight: 600, color: '#FFFFFF', whiteSpace: 'nowrap' }}>{item.value}</div>
              </div>
            ))}
          </div>
        </AbsoluteFill>
      )}

      {captionText && (
        <div style={{ position: 'absolute', bottom: 34, left: 0, right: 0, display: 'flex', justifyContent: 'center', paddingInline: 80 }}>
          <div style={{ backgroundColor: 'rgba(8, 13, 24, 0.86)', border: '1px solid rgba(226,232,240,0.16)', borderBottom: '3px solid #0C66E4', color: '#F8FAFC', padding: '13px 30px', borderRadius: 4, fontSize: 23, fontWeight: 500, textAlign: 'center', maxWidth: 1440, opacity: captionOpacity }}>
            {captionText}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
