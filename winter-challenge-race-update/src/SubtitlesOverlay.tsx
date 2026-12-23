import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { PALETTE, SUBTITLE_CUES } from './types';

const FONT_SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';

export const SubtitlesOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const cue = SUBTITLE_CUES.find((c) => frame >= c.startFrame && frame < c.endFrame);
  if (!cue) {
    return null;
  }

  const localFrame = frame - cue.startFrame;
  const remaining = cue.endFrame - frame;
  const fade = Math.min(
    interpolate(localFrame, [0, 6], [0, 1], { extrapolateRight: 'clamp' }),
    interpolate(remaining, [0, 5], [0, 1], { extrapolateRight: 'clamp' })
  );

  const isCalm = cue.state === 'B';
  const isEnd = cue.state === 'D';
  const color = isCalm
    ? PALETTE.socraticIvory
    : isEnd
      ? PALETTE.endText
      : PALETTE.hitText;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 64,
        paddingLeft: 180,
        paddingRight: 180,
      }}
    >
      <div
        style={{
          fontFamily: FONT_SANS,
          fontSize: 27,
          fontWeight: isCalm ? 400 : 500,
          lineHeight: 1.4,
          letterSpacing: isCalm ? '0.015em' : '0.005em',
          textAlign: 'center',
          color,
          opacity: fade * (isCalm ? 0.88 : isEnd ? 0.72 : 0.92),
          textShadow: '0 1px 10px rgba(0, 0, 0, 0.85)',
          maxWidth: 1440,
          padding: '8px 18px',
          backgroundColor: 'rgba(5, 5, 7, 0.42)',
          borderRadius: 4,
        }}
      >
        {cue.text}
      </div>
    </AbsoluteFill>
  );
};
