import React from "react";
import { Composition } from "remotion";
import { UnifiedFiveActFilm } from "./UnifiedFiveActFilm";
import { TEMPLATE_CONFIG } from "./templateConfig";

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
        durationInFrames={TEMPLATE_CONFIG.totalFrames}
        fps={TEMPLATE_CONFIG.fps}
        width={TEMPLATE_CONFIG.width}
        height={TEMPLATE_CONFIG.height}
      />
      <Composition
        id="UnifiedFiveActTransit"
        component={UnifiedFiveActTransitFilm}
        durationInFrames={TEMPLATE_CONFIG.totalFrames}
        fps={TEMPLATE_CONFIG.fps}
        width={TEMPLATE_CONFIG.width}
        height={TEMPLATE_CONFIG.height}
      />
    </>
  );
};
