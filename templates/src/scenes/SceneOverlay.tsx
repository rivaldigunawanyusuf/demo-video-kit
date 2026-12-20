import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';

export type HudTone = 'blue' | 'green' | 'amber' | 'red' | 'purple';

export interface SceneOverlayProps {
  logoFile?: string;
  chapterNumber?: string;
  chapterTitle?: string;
  caption?: string;
  hudText?: string;
  hudTone?: HudTone;
}

const FONT_STACK = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Helvetica Neue", sans-serif';
const MONO_STACK = 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace';

const TONE_MAP: Record<HudTone, { accent: string; marker: string; isCheck?: boolean }> = {
  blue: { accent: '#3B82F6', marker: '#60A5FA' },
  green: { accent: '#2563EB', marker: '#2563EB', isCheck: true },
  amber: { accent: '#F59E0B', marker: '#FCD34D' },
  red: { accent: '#EF4444', marker: '#FCA5A5' },
  purple: { accent: '#818CF8', marker: '#A5B4FC' },
};

export const SceneOverlay: React.FC<SceneOverlayProps> = ({
  logoFile = '',
  chapterNumber = '01',
  chapterTitle = 'DEMO CHAPTER',
  caption = '',
  hudText = '',
  hudTone = 'blue',
}) => {
  const tone = TONE_MAP[hudTone] ?? TONE_MAP.blue;

  return (
    <AbsoluteFill style={{ backgroundColor: 'transparent', fontFamily: FONT_STACK }}>
      {/* Top-left rectangular broadcast chapter index plate */}
      <div
        style={{
          position: 'absolute',
          top: 24,
          left: 28,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          backgroundColor: 'rgba(15, 23, 42, 0.93)',
          border: '1px solid rgba(255,255,255,0.16)',
          borderLeft: '4px solid #0C66E4',
          borderRadius: 4,
          padding: '8px 18px 8px 12px',
          boxShadow: '0 8px 22px rgba(0,0,0,0.36)',
        }}
      >
        {logoFile && (
          <>
            <Img src={staticFile(logoFile)} style={{ width: 28, height: 28, borderRadius: 6 }} />
            <div style={{ width: 1, height: 20, backgroundColor: 'rgba(255,255,255,0.22)' }} />
          </>
        )}
        <span style={{ fontFamily: MONO_STACK, color: '#93C5FD', fontSize: 14, fontWeight: 800, fontVariantNumeric: 'tabular-nums', letterSpacing: '0.06em' }}>
          {chapterNumber}
        </span>
        <span style={{ color: '#FFFFFF', fontSize: 15, fontWeight: 700, letterSpacing: '0.05em' }}>
          {chapterTitle}
        </span>
      </div>

      {/* Top-right sharp architectural telemetry flag */}
      {hudText && (
        <div
          style={{
            position: 'absolute',
            top: 24,
            right: 28,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            backgroundColor: 'rgba(15, 23, 42, 0.93)',
            border: '1px solid rgba(255,255,255,0.16)',
            borderRight: `4px solid ${tone.accent}`,
            borderRadius: 4,
            padding: '9px 18px 9px 14px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.36)',
          }}
        >
          {tone.isCheck ? (
            <span style={{ width: 16, height: 16, borderRadius: 2, backgroundColor: tone.marker, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                <path d="M2.2 6.3L4.9 9L9.8 3.2" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="square" />
              </svg>
            </span>
          ) : (
            <span style={{ width: 8, height: 8, borderRadius: 1, backgroundColor: tone.marker }} />
          )}
          <span style={{ color: '#F8FAFC', fontSize: 15, fontWeight: 700, letterSpacing: '0.03em' }}>
            {hudText}
          </span>
        </div>
      )}

      {/* High-contrast bottom subtitle plate (hidden when no active cue) */}
      {caption && (
        <div style={{ position: 'absolute', bottom: 24, left: 0, right: 0, display: 'flex', justifyContent: 'center', paddingInline: 48 }}>
          <div
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.92)',
              border: '1px solid rgba(255,255,255,0.16)',
              borderBottom: '3px solid #0C66E4',
              color: '#F8FAFC',
              padding: '13px 30px',
              borderRadius: 4,
              fontSize: 22,
              fontWeight: 500,
              lineHeight: 1.32,
              textAlign: 'center',
              maxWidth: 1540,
              boxShadow: '0 10px 26px rgba(0,0,0,0.4)',
            }}
          >
            {caption}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
