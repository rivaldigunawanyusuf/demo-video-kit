import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { useActiveCue, type SubtitleCue } from './Subtitle';

export interface OutroBrandConfig {
  name: string;
  logoFile?: string;
  outro: {
    archEyebrow: string;
    archTitleTop: string;
    archTitleAccent: string;
    archRows: { key: string; val: string }[];
    nodes: { label: string; sub: string; color: string }[];
    closingTagline: string;
    closingStrip: { label: string; value: string; flex?: number }[];
    citations?: {
      researchTitle: string;
      researchItems: string[];
      standardsTitle: string;
      standardsItems: string[];
    };
  };
}

interface OutroArchitectureSceneProps {
  brand: OutroBrandConfig;
  cues: SubtitleCue[];
  beats: number[];
  durationFrames: number;
}

const FONT_STACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Helvetica Neue", sans-serif';
const MONO_STACK = 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace';

const NODE_POSITIONS = [
  { x: 440, y: 260 },
  { x: 1480, y: 260 },
  { x: 440, y: 750 },
  { x: 1480, y: 750 },
];

function beatOpacity(frame: number, start: number, end: number, fade = 12): number {
  const fi = interpolate(frame, [start, start + fade], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const fo = interpolate(frame, [end - fade, end], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return Math.min(fi, fo);
}

export const OutroArchitectureScene: React.FC<OutroArchitectureSceneProps> = ({ brand, cues, beats, durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { text: captionText, opacity: captionOpacity } = useActiveCue(cues);

  const total = Math.max(90, durationFrames);
  const b1End = beats[0] != null && beats[0] > 0 ? Math.round(beats[0] * fps) : Math.round(total * 0.36);
  const b2End = beats[1] != null && beats[1] > 0 ? Math.round(beats[1] * fps) : Math.round(total * 0.70);

  const b1Op = beatOpacity(frame, 0, b1End + 8, 12);
  const b2Op = beatOpacity(frame, b1End - 8, b2End + 8, 12);
  const b3Op = interpolate(frame, [b2End - 8, b2End + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const b1Spring = spring({ frame, fps, config: { damping: 16, stiffness: 108 } });
  const b2Local = Math.max(0, frame - (b1End - 8));
  const beamDraw = interpolate(b2Local, [6, 48], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const nodeSpring = spring({ frame: Math.max(0, b2Local - 14), fps, config: { damping: 15, stiffness: 120 } });
  const pulse = (frame % 60) / 60;

  const b3Local = Math.max(0, frame - (b2End - 8));
  const b3Text = spring({ frame: Math.max(0, b3Local - 8), fps, config: { damping: 15, stiffness: 105 } });

  return (
    <AbsoluteFill style={{ backgroundColor: '#080D18', fontFamily: FONT_STACK, color: '#F8FAFC', overflow: 'hidden' }}>
      {b1Op > 0.01 && (
        <AbsoluteFill style={{ opacity: b1Op, background: 'radial-gradient(circle at 75% 50%, rgba(12,102,228,0.18) 0%, #080D18 65%)', display: 'flex', justifyContent: 'center', paddingLeft: 112 }}>
          <div style={{ maxWidth: 820, opacity: b1Spring, transform: `translateY(${interpolate(b1Spring, [0, 1], [28, 0])}px)` }}>
            <div style={{ fontFamily: MONO_STACK, fontSize: 15, letterSpacing: '0.18em', color: '#93C5FD', marginBottom: 20 }}>{brand.outro.archEyebrow}</div>
            <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.03em', color: '#FFFFFF' }}>
              {brand.outro.archTitleTop}
              <br />
              <span style={{ color: '#60A5FA' }}>{brand.outro.archTitleAccent}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 38 }}>
              {brand.outro.archRows.map((row) => (
                <div key={row.key} style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 19, color: '#E2E8F0' }}>
                  <span style={{ width: 16, height: 2, backgroundColor: '#60A5FA', flexShrink: 0 }} />
                  <span style={{ fontFamily: MONO_STACK, fontSize: 13, fontWeight: 700, letterSpacing: '0.14em', color: '#93C5FD', width: 108, flexShrink: 0 }}>{row.key}</span>
                  <span style={{ fontWeight: 500 }}>{row.val}</span>
                </div>
              ))}
            </div>
          </div>
        </AbsoluteFill>
      )}

      {b2Op > 0.01 && (
        <AbsoluteFill style={{ opacity: b2Op, background: 'radial-gradient(circle at 50% 50%, #102042 0%, #080D18 72%)' }}>
          <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0 }}>
            {brand.outro.nodes.slice(0, 4).map((n, i) => {
              const pos = NODE_POSITIONS[i];
              const px = 960 + (pos.x - 960) * ((pulse + i * 0.25) % 1) * beamDraw;
              const py = 505 + (pos.y - 505) * ((pulse + i * 0.25) % 1) * beamDraw;
              return (
                <g key={n.label}>
                  <line x1="960" y1="505" x2={pos.x} y2={pos.y} stroke={n.color} strokeWidth="2.5" strokeDasharray="700" strokeDashoffset={700 * (1 - beamDraw)} strokeOpacity="0.72" />
                  <circle cx={px} cy={py} r="5.5" fill={n.color} opacity={beamDraw} />
                </g>
              );
            })}
          </svg>
          <div style={{ position: 'absolute', left: 960 - 94, top: 505 - 94, width: 188, height: 188, borderRadius: 24, backgroundColor: 'rgba(15,23,42,0.92)', border: '1.5px solid #60A5FA', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${interpolate(nodeSpring, [0, 1], [0.85, 1])})` }}>
            {brand.logoFile ? (
              <Img src={staticFile(brand.logoFile)} style={{ width: 108, height: 108, borderRadius: 22 }} />
            ) : (
              <div style={{ fontSize: 28, fontWeight: 800, color: '#FFFFFF' }}>{brand.name.slice(0, 2).toUpperCase()}</div>
            )}
          </div>
          {brand.outro.nodes.slice(0, 4).map((n, i) => {
            const pos = NODE_POSITIONS[i];
            return (
              <div key={n.label} style={{ position: 'absolute', left: pos.x - 220, top: pos.y - 68, width: 440, height: 136, padding: '0 28px', borderRadius: 8, backgroundColor: 'rgba(15,23,42,0.92)', border: '1px solid rgba(226,232,240,0.14)', borderLeft: `4px solid ${n.color}`, display: 'flex', flexDirection: 'column', justifyContent: 'center', opacity: nodeSpring }}>
                <div style={{ fontSize: 25, fontWeight: 700, color: '#FFFFFF' }}>{n.label}</div>
                <div style={{ fontFamily: MONO_STACK, fontSize: 15, color: n.color, marginTop: 8 }}>{n.sub}</div>
              </div>
            );
          })}
        </AbsoluteFill>
      )}

      {b3Op > 0.01 && (
        <AbsoluteFill style={{ opacity: b3Op, background: 'radial-gradient(circle at 50% 42%, #0D2958 0%, #080D18 72%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingBottom: 92 }}>
          {brand.logoFile && <Img src={staticFile(brand.logoFile)} style={{ width: 86, height: 86, borderRadius: 20, marginBottom: 18 }} />}
          <div style={{ fontSize: 74, fontWeight: 800, letterSpacing: '-0.04em', color: '#FFFFFF', opacity: b3Text, lineHeight: 1.02 }}>{brand.name}</div>
          <div style={{ fontSize: 28, fontWeight: 500, color: '#93C5FD', marginTop: 8, opacity: b3Text }}>{brand.outro.closingTagline}</div>
          <div style={{ position: 'relative', width: 1160, marginTop: 26, display: 'flex', borderTop: '1px solid rgba(226,232,240,0.20)', borderBottom: '1px solid rgba(226,232,240,0.20)', backgroundColor: 'rgba(8,13,24,0.56)', opacity: b3Text }}>
            <div style={{ position: 'absolute', top: -1, left: 0, width: 8, height: 8, borderTop: '2px solid #60A5FA', borderLeft: '2px solid #60A5FA' }} />
            <div style={{ position: 'absolute', bottom: -1, right: 0, width: 8, height: 8, borderBottom: '2px solid #60A5FA', borderRight: '2px solid #60A5FA' }} />
            {brand.outro.closingStrip.map((col, idx) => (
              <div key={col.label} style={{ flex: col.flex ?? 1, padding: '13px 24px', textAlign: 'center', borderLeft: idx === 0 ? 'none' : '1px solid rgba(226,232,240,0.16)' }}>
                <div style={{ fontFamily: MONO_STACK, fontSize: 11.5, letterSpacing: '0.14em', color: '#93C5FD', marginBottom: 5 }}>{col.label}</div>
                <div style={{ fontFamily: MONO_STACK, fontSize: 16, fontWeight: 600, color: '#F8FAFC', whiteSpace: 'nowrap' }}>{col.value}</div>
              </div>
            ))}
          </div>
          {brand.outro.citations && (
            <div style={{ width: 1160, marginTop: 22, display: 'flex', borderRadius: 4, backgroundColor: 'rgba(15,23,42,0.78)', border: '1px solid rgba(226,232,240,0.14)', borderTop: '2px solid #60A5FA', padding: '14px 22px', gap: 22, opacity: b3Text }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: MONO_STACK, fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', color: '#93C5FD', marginBottom: 6 }}>{brand.outro.citations.researchTitle}</div>
                {brand.outro.citations.researchItems.map((line) => (
                  <div key={line} style={{ fontSize: 12.5, color: '#CBD5E1', lineHeight: 1.48, marginTop: 3 }}>{line}</div>
                ))}
              </div>
              <div style={{ width: 1, backgroundColor: 'rgba(226,232,240,0.16)', flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: MONO_STACK, fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', color: '#93C5FD', marginBottom: 6 }}>{brand.outro.citations.standardsTitle}</div>
                {brand.outro.citations.standardsItems.map((line) => (
                  <div key={line} style={{ fontSize: 12.5, color: '#CBD5E1', lineHeight: 1.48, marginTop: 3 }}>{line}</div>
                ))}
              </div>
            </div>
          )}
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
