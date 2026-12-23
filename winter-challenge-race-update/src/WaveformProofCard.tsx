import React from 'react';
import {
  AbsoluteFill,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { PALETTE } from './types';

interface WaveformProofCardProps {
  proofVideoSrc?: string;
  useProofVideo: boolean;
  frozen?: boolean;
}

const FONT_MONO = '"JetBrains Mono", "Fira Code", ui-monospace, monospace';
const FONT_SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';

const BAR_COUNT = 88;
const LIMIT_RATIO = 30 / 33;

const barHeightAt = (idx: number, tRatio: number): number => {
  const waveA = Math.abs(Math.sin(idx * 0.43 + 0.8));
  const waveB = Math.abs(Math.cos(idx * 1.17 + 2.1));
  const envelope = idx > BAR_COUNT * 0.88 ? 0.55 : idx < 3 ? 0.25 : 0.88;
  const activeBoost = idx / BAR_COUNT <= tRatio ? 1.0 : 0.42;
  return Math.max(0.14, Math.min(0.96, (waveA * 0.58 + waveB * 0.42) * envelope * activeBoost));
};

export const WaveformProofCard: React.FC<WaveformProofCardProps> = ({
  proofVideoSrc = 'proof/tokenpocket_overflow_screenrec.mp4',
  useProofVideo,
  frozen = false,
}) => {
  const frame = useCurrentFrame();
  const effectiveFrame = frozen ? 570 : frame;
  const progress = interpolate(effectiveFrame, [0, 480], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const zoom = interpolate(effectiveFrame, [0, 570], [1.0, 1.09], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(effectiveFrame, [0, 570], [0, -56], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const filterStyle = frozen ? 'grayscale(100%) brightness(35%)' : 'none';
  const showChop = effectiveFrame >= 360 || frozen;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.void,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        filter: filterStyle,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 1460,
          height: 680,
          backgroundColor: PALETTE.proofGlass,
          border: `1px solid ${PALETTE.proofBorder}`,
          borderRadius: 6,
          overflow: 'hidden',
          boxShadow: '0 24px 80px rgba(0,0,0,0.65)',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 22,
            left: 24,
            zIndex: 10,
            fontFamily: FONT_MONO,
            fontSize: 16,
            letterSpacing: '0.04em',
            color: 'rgba(244,244,245,0.78)',
            backgroundColor: 'rgba(5,5,7,0.78)',
            border: `1px solid ${PALETTE.proofBorder}`,
            padding: '6px 12px',
            borderRadius: 3,
          }}
        >
          RAW LOG · tokenpocket_charon_master.wav · 33.0s / 30.0s LIMIT
        </div>

        {useProofVideo && (
          <div
            style={{
              width: '100%',
              height: '100%',
              transform: `scale(${zoom}) translateX(${panX}px)`,
              transformOrigin: '80% 50%',
            }}
          >
            <OffthreadVideo
              src={staticFile(proofVideoSrc)}
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: 0.92,
              }}
            />
          </div>
        )}

        {!useProofVideo && (
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              padding: '120px 64px 96px 64px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              transform: `scale(${zoom}) translateX(${panX}px)`,
              transformOrigin: '82% 50%',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontFamily: FONT_MONO,
                fontSize: 15,
                color: PALETTE.metaMuted,
                marginBottom: 20,
              }}
            >
              <span>00:00.0</span>
              <span>00:15.0</span>
              <span style={{ color: PALETTE.proofRed, fontWeight: 700 }}>
                00:30.0 HARD LIMIT
              </span>
              <span style={{ color: PALETTE.proofRed }}>00:33.0 (+3.0s)</span>
            </div>

            <div
              style={{
                position: 'relative',
                height: 280,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                borderTop: `1px solid ${PALETTE.proofBorder}`,
                borderBottom: `1px solid ${PALETTE.proofBorder}`,
                padding: '18px 0',
              }}
            >
              {Array.from({ length: BAR_COUNT }).map((_, i) => {
                const ratio = i / (BAR_COUNT - 1);
                const isOverflow = ratio > LIMIT_RATIO;
                const revealed = ratio <= progress;
                const hPct = barHeightAt(i, progress) * 100;
                const color = isOverflow
                  ? PALETTE.proofRed
                  : revealed
                    ? 'rgba(244,244,245,0.82)'
                    : 'rgba(244,244,245,0.16)';

                return (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      height: `${hPct}%`,
                      backgroundColor: color,
                      borderRadius: 1,
                      opacity: isOverflow && revealed ? 0.96 : 1,
                    }}
                  />
                );
              })}

              <div
                style={{
                  position: 'absolute',
                  top: -28,
                  bottom: -28,
                  left: `${LIMIT_RATIO * 100}%`,
                  width: 3,
                  backgroundColor: PALETTE.proofRed,
                  boxShadow: '0 0 18px rgba(217, 72, 72, 0.55)',
                }}
              />

              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${LIMIT_RATIO * 100}%`,
                  right: 0,
                  backgroundColor: 'rgba(217, 72, 72, 0.14)',
                  pointerEvents: 'none',
                }}
              />
            </div>

            <div
              style={{
                marginTop: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 14,
                fontFamily: FONT_SANS,
                fontSize: 28,
                opacity: showChop ? 1 : 0,
              }}
            >
              <span style={{ color: 'rgba(244,244,245,0.75)' }}>“TokenPocket</span>
              <span
                style={{
                  color: PALETTE.proofRed,
                  textDecoration: 'line-through',
                  textDecorationThickness: 3,
                  fontFamily: FONT_MONO,
                  fontWeight: 700,
                }}
              >
                kills the toll.”
              </span>
              <span
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 15,
                  color: PALETTE.proofRed,
                  border: `1px solid ${PALETTE.proofRed}`,
                  padding: '3px 8px',
                  borderRadius: 2,
                }}
              >
                CLIPPED @ 30.0s
              </span>
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
