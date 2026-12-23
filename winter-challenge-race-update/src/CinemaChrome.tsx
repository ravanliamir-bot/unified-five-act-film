import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { PALETTE } from "./types";

interface CinemaChromeProps {
  isSilence: boolean;
  isIvory: boolean;
}

export const CinemaChrome: React.FC<CinemaChromeProps> = ({ isSilence, isIvory }) => {
  const frame = useCurrentFrame();

  if (isSilence) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: "#000000",
          pointerEvents: "none",
        }}
      />
    );
  }

  const grainSeed = (Math.floor(frame / 2) % 97) + 1;

  return (
    <>
      <AbsoluteFill
        style={{
          backgroundColor: isIvory ? PALETTE.ivory : PALETTE.void,
          pointerEvents: "none",
        }}
      />
      <AbsoluteFill
        style={{
          background: isIvory
            ? "radial-gradient(ellipse at center, rgba(234,226,211,0) 56%, rgba(21,20,18,0.12) 100%)"
            : "radial-gradient(ellipse at center, rgba(5,5,7,0) 44%, rgba(0,0,0,0.68) 100%)",
          pointerEvents: "none",
        }}
      />
      <AbsoluteFill
        style={{
          opacity: isIvory ? 0.032 : 0.04,
          mixBlendMode: isIvory ? "multiply" : "screen",
          pointerEvents: "none",
        }}
      >
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <filter id={`film-grain-${grainSeed}`}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves={2}
              seed={grainSeed}
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#film-grain-${grainSeed})`} />
        </svg>
      </AbsoluteFill>
    </>
  );
};
