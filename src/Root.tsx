import React from "react";
import { Composition } from "remotion";
import { UnifiedFiveActFilm } from "./UnifiedFiveActFilm";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="UnifiedFiveActTokenPocket"
        component={UnifiedFiveActFilm}
        durationInFrames={540}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          variant: "tokenpocket" as const,
        }}
      />
      <Composition
        id="UnifiedFiveActTransit"
        component={UnifiedFiveActFilm}
        durationInFrames={540}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          variant: "transit" as const,
        }}
      />
    </>
  );
};
