import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ActSixOutro } from "./ActSixOutro";

export type FilmVariant = "tokenpocket" | "transit";

export interface UnifiedFiveActFilmProps {
  variant: FilmVariant;
  customEndMark?: React.ReactNode;
}

const WIDTH = 1080;
const HEIGHT = 1920;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const TOTAL_FRAMES = 540;
const DOOR_COUNT = 31;
const PARTICLE_COUNT = 96;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 3);
}

function easeInOutCubic(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function heavyDampedSpring(t: number): number {
  const u = clamp01(t);
  if (u === 0) return 0;
  if (u === 1) return 1;
  return 1 - Math.exp(-8.5 * u) * Math.cos(14 * u);
}

function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpHex(a: string, b: string, t: number): string {
  const u = clamp01(t);
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const r = Math.round(lerp(ar, br, u));
  const g = Math.round(lerp(ag, bg, u));
  const bl = Math.round(lerp(ab, bb, u));
  return `rgb(${r}, ${g}, ${bl})`;
}

function buildOrganicMembranePath(
  cx: number,
  cy: number,
  baseRadius: number,
  phase: number,
  asymmetry: number,
  layerIndex: number
): string {
  const segments = 64;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const w1 = Math.sin(theta * 3 + phase + layerIndex * 1.1) * 0.11;
    const w2 = Math.cos(theta * 5 - phase * 1.35 + layerIndex * 0.7) * 0.075;
    const w3 = Math.sin(theta * 7 + phase * 0.8 + layerIndex * 1.9) * 0.045;
    const pinch =
      -Math.abs(Math.sin(theta * 2 + phase * 0.55 + layerIndex * 0.4)) *
      0.16 *
      asymmetry;
    const r = baseRadius * (1 + asymmetry * (w1 + w2 + w3) + pinch);
    const sx = 1 + 0.08 * asymmetry * Math.sin(phase * 0.9 + layerIndex);
    const sy = 1 - 0.1 * asymmetry * Math.cos(phase * 0.8 + layerIndex);
    pts.push({
      x: cx + Math.cos(theta) * r * sx,
      y: cy + Math.sin(theta) * r * sy,
    });
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < segments; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % segments];
    const mx = ((p1.x + p2.x) * 0.5).toFixed(1);
    const my = ((p1.y + p2.y) * 0.5).toFixed(1);
    d += ` Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${mx} ${my}`;
  }
  return `${d} Z`;
}

function buildHeartbeatPath(progress: number): { d: string; length: number } {
  const startX = 110;
  const endX = 970;
  const baseY = 1265;
  const width = endX - startX;
  const steps = 120;
  let d = "";
  let totalLen = 0;
  let prevX = startX;
  let prevY = baseY;

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = startX + u * width;

    // Deterministic escalating choking heartbeat spikes
    let spike = 0;
    const beats = [0.16, 0.34, 0.49, 0.61, 0.72, 0.81, 0.89, 0.95];
    for (let b = 0; b < beats.length; b++) {
      const dist = u - beats[b];
      const amp = 42 + b * 17 + progress * 24;
      const sharp = Math.exp(-Math.pow(dist / 0.012, 2)) * -amp;
      const drop =
        Math.exp(-Math.pow((dist - 0.014) / 0.01, 2)) * (amp * 0.58);
      const pre =
        Math.exp(-Math.pow((dist + 0.015) / 0.01, 2)) * (amp * 0.24);
      spike += sharp + drop + pre;
    }

    const tremor =
      (Math.sin(u * 95 + progress * 28) * 5 +
        Math.cos(u * 170 - progress * 21) * 3) *
      (0.35 + 0.65 * progress);

    const y = baseY + spike + tremor;
    if (i === 0) {
      d = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
    } else {
      d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
      totalLen += Math.hypot(x - prevX, y - prevY);
    }
    prevX = x;
    prevY = y;
  }

  return { d, length: Math.max(1, totalLen) };
}

interface DustParticle {
  angle: number;
  speed: number;
  radius: number;
  driftY: number;
  delay: number;
  warm: boolean;
}

const DEFAULT_END_MARK = (variant: FilmVariant): React.ReactNode => {
  if (variant === "transit") {
    return (
      <g>
        <path
          d="M 484 1406 L 484 1346 A 56 56 0 0 1 596 1346 L 596 1406"
          fill="none"
          stroke="#ffd28a"
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <line
          x1={506}
          y1={1390}
          x2={574}
          y2={1390}
          stroke="#ffb347"
          strokeWidth={2.5}
          strokeLinecap="round"
          opacity={0.9}
        />
        <line
          x1={520}
          y1={1406}
          x2={560}
          y2={1406}
          stroke="#ffb347"
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.55}
        />
        <circle cx={540} cy={1346} r={7} fill="#fff3d1" opacity={0.95} />
      </g>
    );
  }

  return (
    <g>
      <path
        d="M 540 1296 L 592 1318 L 592 1364 C 592 1396 568 1418 540 1428 C 512 1418 488 1396 488 1364 L 488 1318 Z"
        fill="none"
        stroke="#ffd28a"
        strokeWidth={3.2}
        strokeLinejoin="round"
      />
      <path
        d="M 540 1326 L 560 1354 L 540 1384 L 520 1354 Z"
        fill="#ffb347"
        fillOpacity={0.22}
        stroke="#fff3d1"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </g>
  );
};

export const UnifiedFiveActFilm: React.FC<UnifiedFiveActFilmProps> = ({
  variant,
  customEndMark,
}) => {
  const rawFrame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const frame = Math.max(0, Math.min(TOTAL_FRAMES - 1, rawFrame));
  const isDeadStillness = frame >= 355 && frame < 375;
  const f = isDeadStillness ? 355 : frame;
  const t = f / fps;

  // Deterministic particle table for Act 5 collapse dust
  const particles = useMemo<DustParticle[]>(() => {
    const arr: DustParticle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      arr.push({
        angle: (i / PARTICLE_COUNT) * Math.PI * 2 + (hash01(i * 3.1) - 0.5) * 0.28,
        speed: 180 + hash01(i * 7.7) * 580,
        radius: 1.8 + hash01(i * 11.3) * 4.4,
        driftY: -30 - hash01(i * 19.9) * 90,
        delay: hash01(i * 29.3) * 0.14,
        warm: hash01(i * 41.7) > 0.32,
      });
    }
    return arr;
  }, []);

  // Act progress values
  const p2 = clamp01((f - 90) / 105); // 90..195
  const p3 = clamp01((f - 195) / 105); // 195..300
  const p4 = clamp01((f - 300) / 55); // 300..355
  const p5 = clamp01((frame - 375) / 165); // 375..540
  const t5 = Math.max(0, (frame - 375) / fps);

  // Camera zoom & micro-shake
  let zoom = 1;
  let shakeX = 0;
  let shakeY = 0;

  if (f >= 195 && f < 300) {
    zoom = lerp(1.0, 1.18, easeInOutCubic(p3));
    const amp = (1.5 + p3 * 8.5) * (0.4 + 0.6 * Math.abs(Math.sin(f * 0.7)));
    shakeX = (Math.sin(f * 19.3) + Math.cos(f * 7.1) * 0.6) * amp;
    shakeY = (Math.cos(f * 23.7) + Math.sin(f * 11.3) * 0.5) * amp;
  } else if (f >= 300 && f < 375) {
    zoom = 1.18;
    if (!isDeadStillness) {
      const amp = 7 + p4 * 11;
      shakeX = Math.sin(f * 29.1) * amp;
      shakeY = Math.cos(f * 31.7) * amp;
    }
  } else if (frame >= 375) {
    zoom = lerp(1.18, 1.0, easeOutCubic(clamp01((frame - 375) / 68)));
  }

  // Background color arc
  let bgCenter = "#050608";
  let bgEdge = "#020304";

  if (frame >= 90 && frame < 195) {
    bgCenter = lerpHex("#050608", "#0a111a", p2);
    bgEdge = lerpHex("#020304", "#04060a", p2);
  } else if (frame >= 195 && frame < 300) {
    bgCenter = lerpHex("#0a111a", "#0d131d", p3);
    bgEdge = "#030407";
  } else if (frame >= 300 && frame < 355) {
    const strobe = Math.sin(f * 2.15) > 0.68 ? 0.14 : 0;
    bgCenter = lerpHex("#0d131d", "#1c2838", strobe);
    bgEdge = lerpHex("#030407", "#1a060a", p4 * 0.6);
  } else if (isDeadStillness) {
    bgCenter = "#050607";
    bgEdge = "#020203";
  } else if (frame >= 375) {
    const warmIn = easeOutCubic(clamp01((frame - 380) / 72));
    bgCenter = lerpHex("#101722", "#142030", warmIn);
    bgEdge = lerpHex("#050608", "#0b121c", warmIn);
  }

  // Orb position, radius, color, opacity
  let orbCx = CX;
  let orbCy = CY;
  let orbR = 68;
  let haloR = 265;
  let orbCore = "#fff3d1";
  let orbMid = "#ffb347";
  let orbOuter = "#e57b1b";
  let orbOpacity = 1;

  if (frame < 90) {
    const breath = 0.5 + 0.5 * Math.sin(t * 2.1);
    orbR = 62 + breath * 14;
    haloR = 235 + breath * 75;
  } else if (frame < 195) {
    const beat = 0.5 + 0.5 * Math.sin(t * (3.6 + p2 * 5.2));
    orbR = lerp(66, 46, p2) + beat * lerp(12, 6, p2);
    haloR = lerp(255, 165, p2) + beat * 35;
    orbMid = lerpHex("#ffb347", "#d97a4a", p2);
    orbOuter = lerpHex("#e57b1b", "#6c4f69", p2);
  } else if (frame < 300) {
    const tight = 0.5 + 0.5 * Math.sin(t * 9.5);
    orbR = lerp(46, 33, p3) + tight * 4;
    haloR = lerp(165, 120, p3);
    orbMid = lerpHex("#d97a4a", "#c95b4e", p3);
    orbOuter = lerpHex("#6c4f69", "#4f2230", p3);
  } else if (frame < 375) {
    if (isDeadStillness) {
      orbR = 14;
      haloR = 46;
      orbCore = "#8f949c";
      orbMid = "#4d525a";
      orbOuter = "#181a1f";
      orbOpacity = 0.55;
    } else {
      orbR = lerp(33, 18, p4);
      haloR = lerp(120, 68, p4);
      orbMid = lerpHex("#c95b4e", "#87a4c2", p4 * 0.55);
      orbOuter = lerpHex("#4f2230", "#ff2e4c", p4 * 0.45);
    }
  } else {
    // Act 5: Calm 4-second breathing sanctuary orb
    const rise = easeOutCubic(clamp01((frame - 375) / 62));
    orbCy = lerp(CY, 885, rise);
    const slowBreath = 0.5 + 0.5 * Math.sin((t5 * Math.PI * 2) / 4.0);
    orbR = lerp(28, 72, rise) + slowBreath * 12;
    haloR = lerp(110, 310, rise) + slowBreath * 55;
    orbCore = "#fff6de";
    orbMid = "#ffb347";
    orbOuter = "#d97a22";
    orbOpacity = 1;
  }

  // Act 2 Organic membrane + heartbeat line
  const membraneVisible = frame >= 88 && frame < 375;
  const membraneFadeOut = frame >= 195 ? 1 - clamp01((frame - 195) / 40) : 1;
  const membraneOpacity =
    membraneVisible && !isDeadStillness
      ? clamp01((frame - 88) / 28) * membraneFadeOut
      : 0;
  const membraneRadius = lerp(470, 128, easeInOutCubic(p2));
  const membranePhase = (f - 90) * 0.055;
  const membraneColor = lerpHex("#c89d6b", "#5d7fa3", p2);

  const heartbeat = buildHeartbeatPath(p2);
  const hbVisible = frame >= 98 && frame < 235;
  const hbDraw = clamp01((frame - 98) / 86);
  const hbFade = frame >= 195 ? 1 - clamp01((frame - 195) / 40) : 1;
  const hbOpacity = hbVisible ? hbFade * 0.92 : 0;
  const hbColor = lerpHex("#e6a15c", "#6f9ec9", p2 * 0.72);
  const hbAccent = p2 > 0.62 ? "#ff2e4c" : hbColor;

  // Act 3 Glass/steel walls + mechanical clockwork + lock socket
  const act3Opacity =
    frame >= 195 && frame < 375
      ? isDeadStillness
        ? 0.14
        : frame >= 300
        ? 1 - clamp01((frame - 300) / 38)
        : 1
      : 0;

  const slamTop = heavyDampedSpring((f - 195) / 26);
  const slamRight = heavyDampedSpring((f - 203) / 26);
  const slamBottom = heavyDampedSpring((f - 211) / 26);
  const slamLeft = heavyDampedSpring((f - 219) / 26);

  const cageHalfW = lerp(520, 292, p3);
  const cageHalfH = lerp(640, 318, p3);
  const topY = lerp(-80, CY - cageHalfH, slamTop);
  const bottomY = lerp(HEIGHT + 80, CY + cageHalfH, slamBottom);
  const leftX = lerp(-80, CX - cageHalfW, slamLeft);
  const rightX = lerp(WIDTH + 80, CX + cageHalfW, slamRight);

  // Hard stepped rotation — ZERO smooth easing
  const tickStep = Math.floor(Math.max(0, f - 195) / 5);
  const tickAngleDeg = (tickStep % 12) * 30;
  const ringCx = CX - 188;
  const ringCy = CY;

  // Hollow crimson-pulsing lock socket
  const socketCx = CX + 188;
  const socketCy = CY;
  const socketPulse = 0.55 + 0.45 * Math.sin(f * 0.34);
  const transitCursorOn = Math.floor(f / 4) % 2 === 0;

  // Act 4 — 31 converging doorway/frame rectangles
  const doorsVisible = frame >= 300 && frame < 375;
  const doorPhase = p4 * 1.85;

  // Act 5 — Paradox pulse shockwave + horizon + end mark
  const shockwaveP = clamp01((frame - 375) / 52);
  const shockwaveR = 14 + easeOutCubic(shockwaveP) * 1650;
  const shockwaveOpacity = frame >= 375 && frame < 435 ? 1 - shockwaveP : 0;

  const horizonIn = easeOutCubic(clamp01((frame - 392) / 68));
  const horizonY = 1135;
  const endMarkOpacity = interpolate(frame, [415, 478], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Crimson vignette for Act 3/4 suffocation
  let crimsonVig = 0;
  if (frame >= 195 && frame < 300) {
    crimsonVig = p3 * 0.24 * (0.65 + 0.35 * Math.sin(f * 0.28));
  } else if (frame >= 300 && frame < 355) {
    crimsonVig = 0.3 + p4 * 0.38 * (0.7 + 0.3 * Math.sin(f * 1.4));
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#050608",
        overflow: "hidden",
      }}
    >
      <Sequence from={0} durationInFrames={540}>
      <svg
        width={WIDTH}
        height={HEIGHT}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="bgGrad" cx="50%" cy="50%" r="72%">
            <stop offset="0%" stopColor={bgCenter} />
            <stop offset="100%" stopColor={bgEdge} />
          </radialGradient>

          <radialGradient id="orbHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={orbCore} stopOpacity={0.95} />
            <stop offset="22%" stopColor={orbMid} stopOpacity={0.55} />
            <stop offset="56%" stopColor={orbOuter} stopOpacity={0.18} />
            <stop offset="100%" stopColor={orbOuter} stopOpacity={0} />
          </radialGradient>

          <radialGradient id="orbCoreGrad" cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor={orbCore} />
            <stop offset="55%" stopColor={orbMid} />
            <stop offset="100%" stopColor={orbOuter} />
          </radialGradient>

          <radialGradient id="crimsonVignette" cx="50%" cy="50%" r="65%">
            <stop offset="52%" stopColor="#ff2e4c" stopOpacity={0} />
            <stop offset="100%" stopColor="#ff2e4c" stopOpacity={crimsonVig} />
          </radialGradient>

          <linearGradient id="glassWallTop" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#121a24" stopOpacity={0.96} />
            <stop offset="86%" stopColor="#28394d" stopOpacity={0.72} />
            <stop offset="100%" stopColor="#8eb0cf" stopOpacity={0.65} />
          </linearGradient>

          <linearGradient id="glassWallLeft" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#101720" stopOpacity={0.96} />
            <stop offset="86%" stopColor="#25364a" stopOpacity={0.72} />
            <stop offset="100%" stopColor="#89abc9" stopOpacity={0.6} />
          </linearGradient>

          <linearGradient id="horizonGlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffb347" stopOpacity={0} />
            <stop offset="18%" stopColor="#ffb347" stopOpacity={0.45} />
            <stop offset="50%" stopColor="#fff4d4" stopOpacity={0.98} />
            <stop offset="82%" stopColor="#ffb347" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#ffb347" stopOpacity={0} />
          </linearGradient>

          <linearGradient id="horizonBloom" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffb347" stopOpacity={0} />
            <stop offset="52%" stopColor="#ffb347" stopOpacity={0.22 * horizonIn} />
            <stop offset="100%" stopColor="#ffb347" stopOpacity={0} />
          </linearGradient>

          <filter id="softBlur" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
        </defs>

        {/* Background */}
        <rect width={WIDTH} height={HEIGHT} fill="url(#bgGrad)" />

        {/* Sanctuary horizon atmospheric bloom (Act 5) */}
        {horizonIn > 0 && (
          <g>
            <rect
              x={0}
              y={horizonY - 260}
              width={WIDTH}
              height={420}
              fill="url(#horizonBloom)"
            />
            <rect
              x={0}
              y={horizonY - 4}
              width={WIDTH}
              height={8}
              fill="url(#horizonGlow)"
              opacity={horizonIn * 0.5}
              filter="url(#softBlur)"
            />
            <line
              x1={lerp(CX, 0, horizonIn)}
              y1={horizonY}
              x2={lerp(CX, WIDTH, horizonIn)}
              y2={horizonY}
              stroke="url(#horizonGlow)"
              strokeWidth={2.5}
              opacity={horizonIn}
            />
          </g>
        )}

        {/* Camera Rig Group */}
        <g
          transform={`translate(${CX + shakeX}, ${CY + shakeY}) scale(${zoom}) translate(${-CX}, ${-CY})`}
        >
          {/* Act 4: 31 Nested Converging Doorway Rectangles */}
          {doorsVisible && (
            <g>
              {Array.from({ length: DOOR_COUNT }, (_, i) => {
                const raw = (i / DOOR_COUNT + doorPhase) % 1;
                const depth = Math.pow(raw, 2.3);
                const doorW = lerp(34, 1320, depth);
                const doorH = doorW * 1.62;
                const x = CX - doorW / 2;
                const y = CY - doorH / 2;
                const strobe =
                  Math.sin(f * 1.6 + i * 0.9) > 0.58 ? 0.26 : 0;
                const strokeColor = isDeadStillness
                  ? "#666b73"
                  : i % 5 === 0
                  ? "#ff2e4c"
                  : "#5c7a99";
                const strokeAlpha = isDeadStillness
                  ? 0.14 + depth * 0.14
                  : (0.16 + depth * 0.58 + strobe) * (0.45 + p4 * 0.55);

                return (
                  <g key={i}>
                    <rect
                      x={x}
                      y={y}
                      width={doorW}
                      height={doorH}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={1.2 + depth * 4.2}
                      opacity={clamp01(strokeAlpha)}
                    />
                    {depth > 0.18 && !isDeadStillness && (
                      <rect
                        x={x + doorW * 0.045}
                        y={y + doorH * 0.032}
                        width={doorW * 0.91}
                        height={doorH * 0.936}
                        fill="none"
                        stroke="#8faecc"
                        strokeWidth={0.8 + depth * 1.1}
                        opacity={clamp01(depth * 0.26)}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* Act 2: Organic Translucent Somatic Membrane */}
          {membraneOpacity > 0.005 && (
            <g opacity={membraneOpacity}>
              {[0, 1, 2].map((layer) => (
                <path
                  key={layer}
                  d={buildOrganicMembranePath(
                    CX,
                    CY,
                    membraneRadius + layer * 34,
                    membranePhase * (1 + layer * 0.15),
                    0.22 + p2 * 0.78,
                    layer
                  )}
                  fill={membraneColor}
                  fillOpacity={0.08 + (2 - layer) * 0.04}
                  stroke={membraneColor}
                  strokeWidth={2.2 + (2 - layer) * 1.1}
                  strokeOpacity={0.34 + p2 * 0.34}
                />
              ))}
            </g>
          )}

          {/* Act 2: Jagged Choking Heartbeat Line */}
          {hbOpacity > 0.005 && (
            <path
              d={heartbeat.d}
              fill="none"
              stroke={hbAccent}
              strokeWidth={3.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={heartbeat.length}
              strokeDashoffset={heartbeat.length * (1 - hbDraw)}
              opacity={hbOpacity}
            />
          )}

          {/* Act 3: Claustrophobic Glass/Steel Polygon Cage */}
          {act3Opacity > 0.005 && (
            <g opacity={act3Opacity}>
              {/* Top slamming polygon wall */}
              <polygon
                points={`-120,-120 ${WIDTH + 120},-120 ${rightX + 90},${topY} ${leftX - 90},${topY}`}
                fill="url(#glassWallTop)"
                stroke="#8eb0cf"
                strokeWidth={2.5}
              />
              {/* Bottom slamming polygon wall */}
              <polygon
                points={`${leftX - 90},${bottomY} ${rightX + 90},${bottomY} ${WIDTH + 120},${HEIGHT + 120} -120,${HEIGHT + 120}`}
                fill="url(#glassWallTop)"
                stroke="#8eb0cf"
                strokeWidth={2.5}
              />
              {/* Left slamming polygon wall */}
              <polygon
                points={`-120,-120 ${leftX},${topY - 90} ${leftX},${bottomY + 90} -120,${HEIGHT + 120}`}
                fill="url(#glassWallLeft)"
                stroke="#7da0c0"
                strokeWidth={2.5}
              />
              {/* Right slamming polygon wall */}
              <polygon
                points={`${rightX},${topY - 90} ${WIDTH + 120},-120 ${WIDTH + 120},${HEIGHT + 120} ${rightX},${bottomY + 90}`}
                fill="url(#glassWallLeft)"
                stroke="#7da0c0"
                strokeWidth={2.5}
              />

              {/* Inner glass seam frame */}
              <rect
                x={leftX}
                y={topY}
                width={Math.max(10, rightX - leftX)}
                height={Math.max(10, bottomY - topY)}
                fill="none"
                stroke="#a3c4e0"
                strokeWidth={2}
                opacity={0.55}
              />

              {/* Mechanical Ticking Ring (Hard Stepped Rotation) */}
              <g transform={`translate(${ringCx}, ${ringCy})`}>
                <circle
                  cx={0}
                  cy={0}
                  r={72}
                  fill="rgba(8, 12, 18, 0.72)"
                  stroke="#7f9cb8"
                  strokeWidth={2.5}
                />
                <circle
                  cx={0}
                  cy={0}
                  r={54}
                  fill="none"
                  stroke="#3b5066"
                  strokeWidth={1.5}
                  strokeDasharray="6 6"
                />
                {Array.from({ length: 12 }, (_, k) => {
                  const a = (k / 12) * Math.PI * 2;
                  const x1 = Math.cos(a) * 58;
                  const y1 = Math.sin(a) * 58;
                  const x2 = Math.cos(a) * 69;
                  const y2 = Math.sin(a) * 69;
                  return (
                    <line
                      key={k}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={k % 3 === 0 ? "#c6d9ea" : "#5e7994"}
                      strokeWidth={k % 3 === 0 ? 3 : 1.5}
                    />
                  );
                })}
                <g transform={`rotate(${tickAngleDeg})`}>
                  <line
                    x1={0}
                    y1={10}
                    x2={0}
                    y2={-52}
                    stroke="#eef4fa"
                    strokeWidth={3.5}
                    strokeLinecap="square"
                  />
                  <rect x={-3} y={-55} width={6} height={6} fill="#ff2e4c" />
                </g>
                <circle cx={0} cy={0} r={5} fill="#c6d9ea" />
              </g>

              {/* Hollow Crimson-Pulsing Lock Socket */}
              <g transform={`translate(${socketCx}, ${socketCy})`}>
                <circle
                  cx={0}
                  cy={0}
                  r={70}
                  fill="#030406"
                  stroke="#ff2e4c"
                  strokeWidth={3}
                  opacity={0.55 + socketPulse * 0.45}
                />
                <circle
                  cx={0}
                  cy={0}
                  r={56}
                  fill="none"
                  stroke="#ff2e4c"
                  strokeWidth={1.2}
                  opacity={0.35 + socketPulse * 0.4}
                />
                {variant === "tokenpocket" ? (
                  <g>
                    <circle
                      cx={0}
                      cy={-11}
                      r={16}
                      fill="#030406"
                      stroke="#ff2e4c"
                      strokeWidth={2.6}
                      opacity={0.7 + socketPulse * 0.3}
                    />
                    <polygon
                      points="-7,-2 7,-2 11,30 -11,30"
                      fill="#030406"
                      stroke="#ff2e4c"
                      strokeWidth={2.6}
                      strokeLinejoin="miter"
                      opacity={0.7 + socketPulse * 0.3}
                    />
                  </g>
                ) : (
                  <g>
                    <rect
                      x={-34}
                      y={-22}
                      width={68}
                      height={44}
                      rx={4}
                      fill="#030406"
                      stroke="#ff2e4c"
                      strokeWidth={2.5}
                      opacity={0.7 + socketPulse * 0.3}
                    />
                    <rect
                      x={-4}
                      y={-12}
                      width={8}
                      height={24}
                      fill="#ff2e4c"
                      opacity={transitCursorOn ? 0.95 : 0.14}
                    />
                  </g>
                )}
              </g>
            </g>
          )}

          {/* Core Orb (Always present across all 5 acts) */}
          <g opacity={orbOpacity}>
            <circle cx={orbCx} cy={orbCy} r={haloR} fill="url(#orbHalo)" />
            <circle cx={orbCx} cy={orbCy} r={orbR} fill="url(#orbCoreGrad)" />
          </g>

          {/* Act 5: Golden-white shockwave pulse */}
          {shockwaveOpacity > 0.005 && (
            <g>
              <circle
                cx={CX}
                cy={CY}
                r={shockwaveR}
                fill="none"
                stroke="#fff8e1"
                strokeWidth={lerp(28, 3, shockwaveP)}
                opacity={shockwaveOpacity}
              />
              <circle
                cx={CX}
                cy={CY}
                r={Math.max(0, shockwaveR - 36)}
                fill="none"
                stroke="#ffb347"
                strokeWidth={lerp(18, 2, shockwaveP)}
                opacity={shockwaveOpacity * 0.65}
              />
            </g>
          )}

          {/* Act 5: Collapsing dust particles */}
          {frame >= 375 && (
            <g>
              {particles.map((pt, idx) => {
                const localP = clamp01((p5 - pt.delay) / 0.85);
                if (localP <= 0 || localP >= 1) return null;
                const dist = easeOutCubic(localP) * pt.speed;
                const px = CX + Math.cos(pt.angle) * dist;
                const py = CY + Math.sin(pt.angle) * dist + pt.driftY * localP;
                const alpha = Math.sin(localP * Math.PI) * 0.88;
                return (
                  <circle
                    key={idx}
                    cx={px}
                    cy={py}
                    r={pt.radius * (1 - localP * 0.45)}
                    fill={pt.warm ? "#ffd384" : "#9db8d4"}
                    opacity={alpha}
                  />
                );
              })}
            </g>
          )}
        </g>

        {/* Crimson Suffocation Vignette (Act 3 & 4A) */}
        {crimsonVig > 0.005 && (
          <rect width={WIDTH} height={HEIGHT} fill="url(#crimsonVignette)" />
        )}

        {/* Act 5: Clean Abstract Open-Portal / Shield Mark (or customEndMark swap) */}
        {endMarkOpacity > 0.005 && (
          <g opacity={endMarkOpacity}>
            {customEndMark ? customEndMark : DEFAULT_END_MARK(variant)}
          </g>
        )}
      </svg>
      </Sequence>

      <Sequence from={540} durationInFrames={360}>
        <ActSixOutro variant={variant} />
      </Sequence>
    </AbsoluteFill>
  );
};
