import React from 'react';
import { Composition } from 'remotion';
import { HookCoverScene } from './scenes/HookCoverScene';
import { OutroArchitectureScene } from './scenes/OutroArchitectureScene';
import { ChapterStinger, type ChapterStingerProps } from './scenes/ChapterStinger';
import { SceneOverlay, type SceneOverlayProps } from './scenes/SceneOverlay';
import exampleScript from './VO_SCRIPT.example.json';

export const RemotionRoot: React.FC = () => {
  const fps = exampleScript.fps || 30;
  return (
    <>
      <Composition
        id="HookCard"
        component={HookCoverScene as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={30 * 30}
        fps={fps}
        width={1920}
        height={1080}
        defaultProps={{
          brand: exampleScript.brand,
          cues: [],
          beats: [8, 15, 24],
          durationFrames: 30 * 30,
        }}
      />
      <Composition
        id="OutroCard"
        component={OutroArchitectureScene as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={30 * 22}
        fps={fps}
        width={1920}
        height={1080}
        defaultProps={{
          brand: exampleScript.brand,
          cues: [],
          beats: [7, 14],
          durationFrames: 30 * 22,
        }}
      />
      <Composition
        id="ChapterStinger"
        component={ChapterStinger as React.FC<ChapterStingerProps>}
        durationInFrames={30}
        fps={fps}
        width={1920}
        height={1080}
        defaultProps={{
          logoFile: '',
          chapterNumber: '01',
          chapterTitle: 'CORE WORKFLOW LIVE',
          accentColor: '#2563EB',
        }}
      />
      <Composition
        id="OverlayCard"
        component={SceneOverlay as React.FC<SceneOverlayProps>}
        durationInFrames={30}
        fps={fps}
        width={1920}
        height={1080}
        defaultProps={{
          logoFile: '',
          chapterNumber: '01',
          chapterTitle: 'CORE WORKFLOW LIVE',
          caption: '',
          hudText: '1-Click Setup',
          hudTone: 'blue',
        }}
      />
    </>
  );
};
