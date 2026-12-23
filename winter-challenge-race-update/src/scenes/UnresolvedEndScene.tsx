import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FONT_STACK, MONO_STACK, PALETTE } from "../types";

interface UnresolvedEndSceneProps {
  kicker?: string;
  headline?: string;
  label: string;
  durationFrames: number;
}

export const UnresolvedEndScene: React.FC<UnresolvedEndSceneProps> = ({
  kicker,
  headline,
  label,
  durationFrames,
}) => {
  const frame = useCurrentFrame();

  const fadeIn = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(18, durationFrames - 18), durationFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <AbsoluteFill
      style={{
        paddingLeft: 160,
        paddingRight: 160,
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
        <span>{kicker ?? "OPEN"}</span>
      </div>

      <h2
        style={{
          margin: 0,
          maxWidth: 1320,
          fontSize: 64,
          fontWeight: 400,
          lineHeight: 1.24,
          letterSpacing: "-0.02em",
          color: PALETTE.textSecondary,
        }}
      >
        {headline}
      </h2>

      <div style={{ height: 12 }} />
    </AbsoluteFill>
  );
};
