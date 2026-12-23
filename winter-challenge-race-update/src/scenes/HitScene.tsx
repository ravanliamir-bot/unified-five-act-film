import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_STACK, MONO_STACK, PALETTE } from "../types";

interface HitSceneProps {
  kicker?: string;
  headline?: string;
  label: string;
  durationFrames: number;
  jitter?: boolean;
}

export const HitScene: React.FC<HitSceneProps> = ({
  kicker,
  headline,
  label,
  durationFrames,
  jitter = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 24, stiffness: 150, mass: 0.95 },
  });
  const fadeIn = interpolate(frame, [0, 8], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(8, durationFrames - 10), durationFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const impactDecay = jitter ? Math.exp(-frame * 0.34) : 0;
  const jitterX = jitter && frame < 14 ? Math.sin(frame * 11.7) * 5.2 * impactDecay : 0;
  const jitterY = jitter && frame < 14 ? Math.cos(frame * 14.3) * 2.4 * impactDecay : 0;
  const translateY = interpolate(enter, [0, 1], [24, 0]);
  const ruleScaleX = interpolate(enter, [0, 1], [0, 1]);

  return (
    <AbsoluteFill
      style={{
        paddingLeft: 148,
        paddingRight: 148,
        paddingTop: 108,
        paddingBottom: 230,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        fontFamily: FONT_STACK,
        opacity: Math.min(fadeIn, fadeOut),
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: MONO_STACK,
          fontSize: 18,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          color: PALETTE.metaMuted,
        }}
      >
        <span>{label}</span>
        <span>{kicker ?? ""}</span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          transform: `translate3d(${jitterX.toFixed(2)}px, ${(translateY + jitterY).toFixed(2)}px, 0)`,
        }}
      >
        <div
          style={{
            width: 84,
            height: 2,
            backgroundColor: PALETTE.textPrimary,
            transformOrigin: "left center",
            transform: `scaleX(${ruleScaleX.toFixed(3)})`,
            marginBottom: 42,
            opacity: 0.72,
          }}
        />
        <h1
          style={{
            margin: 0,
            fontSize: 112,
            fontWeight: 700,
            lineHeight: 1.02,
            letterSpacing: "-0.038em",
            color: PALETTE.textPrimary,
            maxWidth: 1460,
          }}
        >
          {headline}
        </h1>
      </div>

      <div style={{ height: 12 }} />
    </AbsoluteFill>
  );
};
