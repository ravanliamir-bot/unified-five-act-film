import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { PALETTE } from './types';

interface SocraticFrameProps {
  question: string;
}

const FONT_SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';

export const SocraticFrame: React.FC<SocraticFrameProps> = ({ question }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const fadeIn = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(12, durationInFrames - 10), durationInFrames],
    [1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );
  const opacity = Math.min(fadeIn, fadeOut);

  const scale = interpolate(frame, [0, durationInFrames], [1.0, 1.015], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const dividerWidth = interpolate(
    Math.sin((frame / Math.max(1, durationInFrames)) * Math.PI * 2),
    [-1, 1],
    [180, 240]
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.void,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 220px 72px 220px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 36,
          opacity,
          transform: `scale(${scale})`,
        }}
      >
        <div
          style={{
            width: dividerWidth,
            height: 1,
            backgroundColor: PALETTE.socraticDivider,
          }}
        />
        <p
          style={{
            margin: 0,
            fontFamily: FONT_SANS,
            fontSize: 54,
            fontWeight: 400,
            lineHeight: 1.38,
            letterSpacing: '-0.01em',
            color: PALETTE.socraticIvory,
            textAlign: 'center',
            maxWidth: 1280,
          }}
        >
          {question}
        </p>
        <div
          style={{
            width: dividerWidth * 0.65,
            height: 1,
            backgroundColor: PALETTE.socraticDivider,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
