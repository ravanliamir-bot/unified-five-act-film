import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { FloodHitLayer } from './FloodHitLayer';
import { SocraticFrame } from './SocraticFrame';
import { SubtitlesOverlay } from './SubtitlesOverlay';
import { WaveformProofCard } from './WaveformProofCard';
import { PALETTE, WinterChallengeProps } from './types';

const FONT_SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Fira Code", ui-monospace, monospace';

const FilmTextureOverlay: React.FC<{ active: boolean }> = ({ active }) => {
  const frame = useCurrentFrame();
  if (!active) return null;

  const seed = frame % 120;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.04,
          mixBlendMode: 'screen',
        }}
      >
        <filter id={`grain-${seed}`}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="2"
            seed={seed}
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain-${seed})`} />
      </svg>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at center, rgba(5,5,7,0) 52%, rgba(5,5,7,0.62) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

const UnresolvedEnd: React.FC = () => {
  const frame = useCurrentFrame();
  const fade = Math.min(
    interpolate(frame, [0, 26], [0, 1], { extrapolateRight: 'clamp' }),
    interpolate(frame, [175, 236], [1, 0], { extrapolateRight: 'clamp' })
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.void,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 112,
        paddingBottom: 70,
        opacity: fade,
      }}
    >
      <div
        style={{
          fontFamily: FONT_SANS,
          fontSize: 44,
          fontWeight: 300,
          letterSpacing: '0.03em',
          color: PALETTE.endText,
        }}
      >
        waiting until it&apos;s good...
      </div>
      <div
        style={{
          fontFamily: FONT_SANS,
          fontSize: 44,
          fontWeight: 300,
          letterSpacing: '0.03em',
          color: PALETTE.endText,
        }}
      >
        waiting until nobody&apos;s watching.
      </div>
    </AbsoluteFill>
  );
};

export const WinterChallengeRaceUpdate: React.FC<WinterChallengeProps> = ({
  audioSrc,
  proofVideoSrc,
  useProofVideo,
  subRumbleSrc,
}) => {
  const frame = useCurrentFrame();
  const isPureBlackSilence =
    (frame >= 450 && frame < 480) ||
    (frame >= 1290 && frame < 1326) ||
    frame >= 2340;

  const metaOpacity =
    frame >= 2140 && frame <= 2380
      ? Math.min(
          interpolate(frame, [2140, 2158], [0, 1], { extrapolateRight: 'clamp' }),
          interpolate(frame, [2356, 2380], [1, 0], { extrapolateRight: 'clamp' })
        )
      : 0;

  const hitRanges: Array<{ from: number; duration: number }> = [
    { from: 0, duration: 210 },
    { from: 210, duration: 240 },
    { from: 660, duration: 210 },
    { from: 870, duration: 210 },
    { from: 1080, duration: 210 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.void }}>
      {audioSrc && <Audio src={staticFile(audioSrc)} volume={1} />}

      {subRumbleSrc &&
        hitRanges.map((r) => (
          <Sequence
            key={`rumble-${r.from}`}
            from={r.from}
            durationInFrames={r.duration}
            layout="none"
          >
            <Audio src={staticFile(subRumbleSrc)} volume={0.18} />
          </Sequence>
        ))}

      <Sequence from={0} durationInFrames={210}>
        <FloodHitLayer hitIndex={1} />
      </Sequence>
      <Sequence from={210} durationInFrames={240}>
        <FloodHitLayer hitIndex={2} />
      </Sequence>
      <Sequence from={450} durationInFrames={30}>
        <AbsoluteFill style={{ backgroundColor: PALETTE.void }} />
      </Sequence>
      <Sequence from={480} durationInFrames={180}>
        <SocraticFrame question="what's the exact worst thing that happens to who you are?" />
      </Sequence>
      <Sequence from={660} durationInFrames={210}>
        <FloodHitLayer hitIndex={3} />
      </Sequence>
      <Sequence from={870} durationInFrames={210}>
        <FloodHitLayer hitIndex={4} />
      </Sequence>
      <Sequence from={1080} durationInFrames={210}>
        <FloodHitLayer hitIndex={5} />
      </Sequence>
      <Sequence from={1290} durationInFrames={36}>
        <AbsoluteFill style={{ backgroundColor: PALETTE.void }} />
      </Sequence>
      <Sequence from={1326} durationInFrames={174}>
        <SocraticFrame question="the work... or the version of you that can't bear to look unfinished?" />
      </Sequence>
      <Sequence from={1500} durationInFrames={570}>
        <WaveformProofCard
          proofVideoSrc={proofVideoSrc}
          useProofVideo={useProofVideo}
          frozen={false}
        />
      </Sequence>
      <Sequence from={2070} durationInFrames={30}>
        <WaveformProofCard
          proofVideoSrc={proofVideoSrc}
          useProofVideo={useProofVideo}
          frozen
        />
      </Sequence>
      <Sequence from={2100} durationInFrames={240}>
        <UnresolvedEnd />
      </Sequence>
      <Sequence from={2340} durationInFrames={60}>
        <AbsoluteFill style={{ backgroundColor: PALETTE.void }} />
      </Sequence>

      <FilmTextureOverlay active={!isPureBlackSilence} />
      <SubtitlesOverlay />

      {metaOpacity > 0 && (
        <div
          style={{
            position: 'absolute',
            right: 44,
            bottom: 34,
            fontFamily: FONT_MONO,
            fontSize: 18,
            color: PALETTE.metaMuted,
            opacity: metaOpacity,
            letterSpacing: '0.02em',
            pointerEvents: 'none',
          }}
        >
          @SuperteamVN @solana&nbsp;&nbsp;#WinterChallenge #RaceUpdates
        </div>
      )}
    </AbsoluteFill>
  );
};
