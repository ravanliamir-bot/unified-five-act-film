import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT_STACK, MONO_STACK, PALETTE } from "./types";

interface ComplianceCardProps {
  handles: string;
  tags: string;
  durationFrames: number;
}

export const ComplianceCard: React.FC<ComplianceCardProps> = ({
  handles,
  tags,
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 24, stiffness: 110, mass: 1.0 },
  });
  const fadeIn = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(18, durationFrames - 10), durationFrames],
    [1, 0.92],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const translateY = interpolate(enter, [0, 1], [18, 0]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PALETTE.void,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        paddingLeft: 140,
        paddingRight: 140,
        fontFamily: FONT_STACK,
        opacity: Math.min(fadeIn, fadeOut),
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 28,
          transform: `translateY(${translateY.toFixed(2)}px)`,
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 56,
            height: 2,
            backgroundColor: PALETTE.hairline,
          }}
        />
        <div
          style={{
            fontSize: 44,
            fontWeight: 600,
            letterSpacing: "-0.02em",
            color: PALETTE.textPrimary,
          }}
        >
          {handles}
        </div>
        <div
          style={{
            fontFamily: MONO_STACK,
            fontSize: 24,
            fontWeight: 500,
            letterSpacing: "0.08em",
            color: PALETTE.metaMuted,
          }}
        >
          {tags}
        </div>
        <div
          style={{
            marginTop: 28,
            fontSize: 18,
            letterSpacing: "0.04em",
            color: "rgba(138, 138, 148, 0.72)",
          }}
        >
          Build log &amp; race update — audio-locked deterministic render.
        </div>
      </div>
    </AbsoluteFill>
  );
};
