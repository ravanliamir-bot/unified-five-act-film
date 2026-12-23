import React from "react";
import {
  AbsoluteFill,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONT_STACK, MONO_STACK, PALETTE } from "../types";

interface ProofSceneProps {
  kicker?: string;
  headline?: string;
  label: string;
  durationFrames: number;
  proofVideoSrc?: string;
  useProofVideo: boolean;
}

const BAR_COUNT = 56;

function pseudoAmp(index: number): number {
  const wave = Math.abs(Math.sin(index * 0.42 + 0.8)) * 0.65;
  const ridge = Math.abs(Math.cos(index * 1.17)) * 0.35;
  return Math.max(0.14, Math.min(1, wave + ridge));
}

export const ProofScene: React.FC<ProofSceneProps> = ({
  kicker,
  headline,
  label,
  durationFrames,
  proofVideoSrc,
  useProofVideo,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 24, stiffness: 120, mass: 1.0 },
  });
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
  const translateY = interpolate(enter, [0, 1], [22, 0]);
  const progress = interpolate(frame, [20, Math.max(40, durationFrames - 40)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const overflowStartRatio = 30 / 33;

  return (
    <AbsoluteFill
      style={{
        paddingLeft: 148,
        paddingRight: 148,
        paddingTop: 100,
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
        <span>{kicker ?? "POSTMORTEM"}</span>
      </div>

      <div
        style={{
          backgroundColor: PALETTE.surface,
          border: `1px solid ${PALETTE.surfaceBorder}`,
          borderRadius: 20,
          padding: "48px 56px",
          display: "flex",
          flexDirection: "column",
          gap: 32,
          transform: `translateY(${translateY.toFixed(2)}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            gap: 32,
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: 48,
              fontWeight: 600,
              letterSpacing: "-0.025em",
              color: PALETTE.textPrimary,
            }}
          >
            {headline}
          </h2>
          <span
            style={{
              fontFamily: MONO_STACK,
              fontSize: 20,
              color: PALETTE.proofAlert,
              letterSpacing: "0.06em",
              whiteSpace: "nowrap",
            }}
          >
            +3.0s OVERFLOW
          </span>
        </div>

        {useProofVideo && proofVideoSrc ? (
          <div
            style={{
              width: "100%",
              height: 360,
              borderRadius: 12,
              overflow: "hidden",
              border: `1px solid ${PALETTE.surfaceBorder}`,
              backgroundColor: "#000000",
            }}
          >
            <OffthreadVideo
              src={staticFile(proofVideoSrc)}
              muted
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </div>
        ) : (
          <div
            style={{
              position: "relative",
              width: "100%",
              paddingTop: 28,
              paddingBottom: 24,
              paddingLeft: 28,
              paddingRight: 28,
              borderRadius: 14,
              backgroundColor: "rgba(5, 5, 7, 0.9)",
              border: `1px solid ${PALETTE.surfaceBorder}`,
              display: "flex",
              flexDirection: "column",
              gap: 24,
            }}
          >
            <div
              style={{
                position: "relative",
                height: 210,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 6,
              }}
            >
              {Array.from({ length: BAR_COUNT }).map((_, i) => {
                const ratio = i / (BAR_COUNT - 1);
                const isClipped = ratio >= overflowStartRatio;
                const active = ratio <= progress;
                const base = pseudoAmp(i);
                const breathe = 1 + 0.08 * Math.sin(frame * 0.14 + i * 0.45);
                const barH = Math.round(base * (active ? breathe : 0.85) * 184);
                return (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      height: barH,
                      borderRadius: 999,
                      backgroundColor: isClipped
                        ? active
                          ? PALETTE.proofAlert
                          : "rgba(201, 74, 74, 0.36)"
                        : active
                          ? PALETTE.textPrimary
                          : "rgba(244, 244, 245, 0.22)",
                    }}
                  />
                );
              })}
              <div
                style={{
                  position: "absolute",
                  left: `${(overflowStartRatio * 100).toFixed(2)}%`,
                  top: -12,
                  bottom: -12,
                  width: 2,
                  backgroundColor: PALETTE.proofAlert,
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontFamily: MONO_STACK,
                fontSize: 17,
                letterSpacing: "0.08em",
                color: PALETTE.metaMuted,
              }}
            >
              <span>00.0s</span>
              <span>OLD HARDCODE: 30.0s CUT</span>
              <span style={{ color: PALETTE.proofAlert }}>33.0s ACTUAL AUDIO</span>
            </div>
          </div>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontFamily: MONO_STACK,
            fontSize: 17,
            color: PALETTE.metaMuted,
            letterSpacing: "0.06em",
          }}
        >
          <span>FIX: getAudioDurationInSeconds() + ffprobe duration lock</span>
          <span>HOLD: ≥ 2.6s CLOSING MARGIN</span>
        </div>
      </div>

      <div style={{ height: 12 }} />
    </AbsoluteFill>
  );
};
