import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT_STACK, PALETTE, type SceneSegment } from "./types";

interface SubtitlesOverlayProps {
  frame: number;
  scenes: SceneSegment[];
  complianceStartFrame: number;
}

function pickSubtitleChunk(text: string, localProgress: number): string {
  const sentences =
    text
      .match(/[^.!?]+[.!?]+["']?|[^.!?]+$/g)
      ?.map((s) => s.trim())
      .filter(Boolean) ?? [text];

  if (sentences.length <= 2) {
    return text;
  }
  const totalChars = sentences.reduce((acc, s) => acc + s.length, 0);
  const targetChar = Math.min(totalChars - 1, Math.max(0, localProgress * totalChars));
  let acc = 0;
  for (let i = 0; i < sentences.length; i++) {
    acc += sentences[i].length;
    if (targetChar < acc) {
      return sentences[i];
    }
  }
  return sentences[sentences.length - 1];
}

export const SubtitlesOverlay: React.FC<SubtitlesOverlayProps> = ({
  frame,
  scenes,
  complianceStartFrame,
}) => {
  if (frame >= complianceStartFrame) {
    return null;
  }

  const active = scenes.find((s) => frame >= s.startFrame && frame < s.endFrame);
  if (!active || active.mood === "SILENCE" || !active.subtitle) {
    return null;
  }

  const localFrame = frame - active.startFrame;
  const duration = Math.max(1, active.endFrame - active.startFrame);
  const progress = localFrame / duration;
  const fadeIn = interpolate(localFrame, [0, 6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    localFrame,
    [Math.max(6, duration - 8), duration],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const isIvory = active.mood === "SOCRATIC";
  const line = pickSubtitleChunk(active.subtitle, progress);

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 78,
        paddingLeft: 180,
        paddingRight: 180,
        opacity: Math.min(fadeIn, fadeOut),
      }}
    >
      <div
        style={{
          fontFamily: FONT_STACK,
          fontSize: 32,
          fontWeight: 500,
          lineHeight: 1.38,
          letterSpacing: "-0.008em",
          textAlign: "center",
          maxWidth: 1380,
          color: isIvory ? PALETTE.ivoryInk : PALETTE.textPrimary,
          backgroundColor: isIvory
            ? "rgba(234, 226, 211, 0.88)"
            : "rgba(5, 5, 7, 0.82)",
          border: isIvory
            ? `1px solid ${PALETTE.ivoryRule}`
            : `1px solid rgba(244, 244, 245, 0.10)`,
          borderRadius: 12,
          padding: "14px 28px",
        }}
      >
        {line}
      </div>
    </AbsoluteFill>
  );
};
