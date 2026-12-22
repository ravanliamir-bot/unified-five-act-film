import React from "react";
import { Composition } from "remotion";
import { UnifiedFiveActFilm } from "./UnifiedFiveActFilm";

const UnifiedFiveActTokenPocketFilm: React.FC = () => {
  return <UnifiedFiveActFilm variant="tokenpocket" />;
};

const UnifiedFiveActTransitFilm: React.FC = () => {
  return <UnifiedFiveActFilm variant="transit" />;
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="UnifiedFiveActTokenPocket"
        component={UnifiedFiveActTokenPocketFilm}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="UnifiedFiveActTransit"
        component={UnifiedFiveActTransitFilm}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
