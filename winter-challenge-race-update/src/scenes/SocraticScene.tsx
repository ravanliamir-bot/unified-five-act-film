import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FONT_STACK, MONO_STACK, PALETTE } from "../types";

interface SocraticSceneProps {
  kicker?: string;
  headline?: string;
  label: string;
  durationFrames: number;
}

export const SocraticScene: React.FC<SocraticSceneProps> = ({
  kicker,
  headline,
  label,
  durationFrames,
}) => {
  const frame = useCurrentFrame();

  const fadeIn = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [Math.max(14, durationFrames - 14), durationFrames],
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
          color: PALETTE.ivoryMuted,
        }}
      >
        <span>{label}</span>
        <span>{kicker ?? "PAUSE"}</span>
      </div>

      <div
        style={{
          maxWidth: 1380,
          display: "flex",
          flexDirection: "column",
          gap: 36,
        }}
      >
        <div
          style={{
            width: 64,
            height: 2,
            backgroundColor: PALETTE.ivoryRule,
          }}
        />
        <h2
          style={{
            margin: 0,
            fontSize: 72,
            fontWeight: 500,
            lineHeight: 1.18,
            letterSpacing: "-0.024em",
            color: PALETTE.ivoryInk,
          }}
        >
          {headline}
        </h2>
      </div>

      <div style={{ height: 12 }} />
    </AbsoluteFill>
  );
};
