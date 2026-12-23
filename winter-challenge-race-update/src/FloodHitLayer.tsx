import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PALETTE } from './types';

interface FloodHitLayerProps {
  hitIndex: 1 | 2 | 3 | 4 | 5;
}

const FONT_SANS = '"Inter", "Helvetica Neue", Arial, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Fira Code", ui-monospace, monospace';

const dampedJitter = (frame: number, seed: number, maxPx = 2.0): number => {
  const local = Math.max(0, frame % 45);
  const env = Math.exp(-local / 11);
  return Math.sin(frame * 1.9 + seed * 3.7) * maxPx * env;
};

const StressWord: React.FC<{
  text: string;
  frame: number;
  seed: number;
  fontFamily?: string;
  fontSize?: number;
  intensity?: number;
}> = ({ text, frame, seed, fontFamily = FONT_SANS, fontSize, intensity = 1 }) => {
  const burst = Math.max(0, Math.sin(frame * 0.85 + seed) * Math.exp(-(frame % 36) / 9));
  const split = Number((1.6 * intensity * burst).toFixed(2));
  const jx = Number(dampedJitter(frame, seed, 1.8 * intensity).toFixed(2));

  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-block',
        fontFamily,
        fontSize,
        transform: `translateX(${jx}px)`,
        color: PALETTE.hitText,
      }}
    >
      <span
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          color: PALETTE.glitchRed,
          opacity: 0.48 * Math.min(1, burst * 1.4),
          transform: `translateX(${-split}px)`,
          pointerEvents: 'none',
        }}
      >
        {text}
      </span>
      <span
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          color: PALETTE.glitchCyan,
          opacity: 0.42 * Math.min(1, burst * 1.4),
          transform: `translateX(${split}px)`,
          pointerEvents: 'none',
        }}
      >
        {text}
      </span>
      <span style={{ position: 'relative' }}>{text}</span>
    </span>
  );
};

export const FloodHitLayer: React.FC<FloodHitLayerProps> = ({ hitIndex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slam = (delay: number, damping = 18, stiffness = 240) =>
    spring({
      frame: Math.max(0, frame - delay),
      fps,
      config: { damping, stiffness, mass: 0.65 },
    });

  const shakeAmp = hitIndex === 5 ? 1.9 : hitIndex >= 3 ? 0.9 : 0.45;
  const globalJitterX = dampedJitter(frame, hitIndex * 5, shakeAmp);
  const globalScale =
    hitIndex === 5
      ? 1 + Math.abs(Math.sin(frame * 0.42)) * 0.008
      : interpolate(frame, [0, 210], [1, 1.012], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.void,
        overflow: 'hidden',
        fontFamily: FONT_SANS,
        color: PALETTE.hitText,
        transform: `translateX(${globalJitterX}px) scale(${globalScale})`,
      }}
    >
      {hitIndex === 1 && (
        <>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
            <div style={{ fontSize: 168, fontWeight: 800, letterSpacing: '-0.04em', color: PALETTE.hitText, opacity: interpolate(frame, [0, 10], [0, 0.15], { extrapolateRight: 'clamp' }), transform: 'rotate(-2.5deg) translateY(-18px)', whiteSpace: 'nowrap' }}>
              “Not ready yet.”
            </div>
          </div>
          <div style={{ position: 'absolute', inset: '140px 140px 180px 140px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 24 }}>
            {[
              { text: 'OH, ADORABLE.', delay: 14, size: 78, weight: 800 },
              { text: 'STILL PROTECTING', delay: 52, size: 68, weight: 700 },
              { text: 'THAT SACRED MUSEUM PIECE', delay: 94, size: 74, weight: 800 },
              { text: 'IN YOUR HEAD', delay: 132, size: 64, weight: 600 },
              { text: 'WHERE NOBODY CAN LAUGH AT IT.', delay: 164, size: 58, weight: 700 },
            ].map((item, idx) => {
              const p = slam(item.delay);
              const opacity = frame < item.delay ? 0 : interpolate(frame - item.delay, [0, 6, 95], [0, 1, idx < 3 ? 0.52 : 0.96], { extrapolateRight: 'clamp' });
              return (
                <div key={item.text} style={{ fontSize: item.size, fontWeight: item.weight, letterSpacing: '-0.03em', lineHeight: 1.04, opacity, transform: `translateY(${(1 - p) * 28}px) translateX(${dampedJitter(frame, idx + 1, 0.8)}px)` }}>
                  {item.text}
                </div>
              );
            })}
          </div>
        </>
      )}

      {hitIndex === 2 && (
        <>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34, opacity: 0.2, transform: `scale(${interpolate(frame, [0, 240], [1.06, 0.94], { extrapolateRight: 'clamp' })})`, pointerEvents: 'none' }}>
            <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: '-0.02em' }}>NOT READY YET · MUSEUM PIECE</div>
            <div style={{ fontSize: 52, fontWeight: 600 }}>GENIUS IN THEORY</div>
            <div style={{ fontSize: 58, fontWeight: 700 }}>NOBODY CAN LAUGH</div>
          </div>
          <div style={{ position: 'absolute', inset: '120px 120px 180px 120px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 32 }}>
            <div style={{ fontSize: 66, fontWeight: 700, letterSpacing: '-0.03em', opacity: interpolate(frame, [0, 12], [0, 0.94], { extrapolateRight: 'clamp' }) }}>
              As long as it rots on <StressWord text="localhost" frame={frame} seed={11} fontFamily={FONT_MONO} fontSize={72} />
            </div>
            <div style={{ fontSize: 52, fontWeight: 500, color: 'rgba(244,244,245,0.72)', opacity: frame >= 56 ? interpolate(frame, [56, 68], [0, 0.85], { extrapolateRight: 'clamp' }) : 0 }}>
              you&apos;re still a genius in theory.
            </div>
            <div style={{ marginTop: 22, height: 112, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT_MONO, fontSize: 96, fontWeight: 700, letterSpacing: '-0.04em' }}>
              {frame >= 110 && frame < 156 && <span style={{ opacity: frame % 9 === 0 ? 0.55 : 1 }}>localhost</span>}
              {frame >= 156 && frame < 194 && <span style={{ opacity: frame % 7 === 0 ? 0.45 : 1 }}>measurable</span>}
              {frame >= 194 && <StressWord text="ordinary" frame={frame} seed={23} fontFamily={FONT_MONO} fontSize={106} intensity={1.3} />}
            </div>
          </div>
        </>
      )}

      {hitIndex === 3 && (
        <>
          {[-170, -88, 92, 174].map((offsetY, i) => (
            <div key={offsetY} style={{ position: 'absolute', left: 0, right: 0, top: `calc(50% + ${offsetY}px)`, textAlign: 'center', fontSize: 132, fontWeight: 900, letterSpacing: '-0.05em', color: PALETTE.hitText, opacity: frame >= 24 + i * 10 ? 0.08 + (i % 2) * 0.05 : 0, transform: `translateY(-50%) translateX(${dampedJitter(frame, i + 9, 2.2)}px)`, pointerEvents: 'none' }}>
              NO ARMOR ON
            </div>
          ))}
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24, paddingBottom: 60 }}>
            <div style={{ fontSize: 44, fontWeight: 500, letterSpacing: '0.02em', color: 'rgba(244,244,245,0.72)', opacity: interpolate(frame, [0, 8], [0, 1], { extrapolateRight: 'clamp' }) }}>
              You don&apos;t even hate failing.
            </div>
            <div style={{ fontSize: 152, fontWeight: 900, letterSpacing: '-0.05em', lineHeight: 0.96, transform: `scale(${0.92 + slam(36, 20, 320) * 0.08})`, opacity: frame >= 36 ? 1 : 0 }}>
              NO ARMOR ON
            </div>
            <div style={{ fontSize: 34, fontFamily: FONT_MONO, letterSpacing: '0.08em', color: 'rgba(244,244,245,0.48)', opacity: frame >= 100 ? (frame % 18 < 14 ? 0.85 : 0.28) : 0 }}>
              CAUGHT TRYING
            </div>
          </div>
        </>
      )}

      {hitIndex === 4 && (
        <>
          {[
            { label: 'one more tweak', x: '11%', y: '22%', rot: -3, op: 0.14, d: 0 },
            { label: 'not yet', x: '68%', y: '18%', rot: 2.2, op: 0.12, d: 18 },
            { label: 'next week', x: '18%', y: '68%', rot: 1.8, op: 0.13, d: 34 },
            { label: 'one more tweak', x: '62%', y: '72%', rot: -2, op: 0.16, d: 52 },
            { label: 'not yet', x: '38%', y: '34%', rot: -1.4, op: 0.1, d: 68 },
            { label: 'next week', x: '44%', y: '56%', rot: 2.5, op: 0.11, d: 84 },
          ].map((g, i) => {
            const driftX = interpolate(frame - g.d, [0, 180], [0, i % 2 === 0 ? 22 : -22], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            return (
              <div key={`${g.label}-${i}`} style={{ position: 'absolute', left: g.x, top: g.y, fontFamily: FONT_MONO, fontSize: 44, fontWeight: 600, color: PALETTE.hitText, opacity: frame >= g.d ? g.op : 0, transform: `rotate(${g.rot}deg) translateX(${driftX}px)`, pointerEvents: 'none' }}>
                {g.label}
              </div>
            );
          })}
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, paddingBottom: 60 }}>
            <div style={{ fontSize: 42, fontWeight: 500, color: 'rgba(244,244,245,0.68)', opacity: interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' }) }}>
              Every &ldquo;one more tweak&rdquo; is just
            </div>
            <div style={{ fontSize: 128, fontWeight: 900, letterSpacing: '-0.045em', transform: `scale(${0.93 + slam(48, 17, 290) * 0.07})` }}>
              a desperate <StressWord text="bribe" frame={frame} seed={37} fontSize={128} intensity={1.35} />
            </div>
          </div>
        </>
      )}

      {hitIndex === 5 && (
        <>
          {frame < 118 && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28 }}>
              <div style={{ fontSize: 112, fontWeight: 900, letterSpacing: '-0.045em', opacity: frame >= 6 ? 1 : 0, transform: `translateX(${dampedJitter(frame, 3, 2.0) - (1 - slam(6)) * 60}px)` }}>
                BLAME THE TOOL
              </div>
              <div style={{ fontSize: 118, fontWeight: 900, letterSpacing: '-0.045em', opacity: frame >= 38 ? 1 : 0, transform: `translateX(${dampedJitter(frame, 7, 2.0) + (1 - slam(38)) * 60}px)` }}>
                DELETE THE DRAFT
              </div>
              <div style={{ fontSize: 48, fontFamily: FONT_MONO, opacity: frame >= 74 ? 0.62 : 0 }}>
                PRETEND YOU NEVER EVEN CARED
              </div>
            </div>
          )}
          {frame >= 118 && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, paddingBottom: 60 }}>
              <div style={{ fontSize: 38, color: 'rgba(244,244,245,0.58)', opacity: interpolate(frame, [118, 130], [0, 1], { extrapolateRight: 'clamp' }) }}>
                You&apos;re not protecting your standards. You&apos;re hiding your
              </div>
              <div style={{ fontSize: 136, fontWeight: 900, letterSpacing: '-0.045em', transform: `scale(${0.92 + slam(126, 22, 300) * 0.08})` }}>
                <StressWord text="shaking hands" frame={frame} seed={53} fontSize={136} intensity={1.45} />
              </div>
            </div>
          )}
        </>
      )}
    </AbsoluteFill>
  );
};
