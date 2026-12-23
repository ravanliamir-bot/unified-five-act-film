import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CinemaChrome } from "./CinemaChrome";
import { ComplianceCard } from "./ComplianceCard";
import { SubtitlesOverlay } from "./SubtitlesOverlay";
import { HitScene } from "./scenes/HitScene";
import { ProofScene } from "./scenes/ProofScene";
import { SocraticScene } from "./scenes/SocraticScene";
import { UnresolvedEndScene } from "./scenes/UnresolvedEndScene";
import { buildTimelineFromAudio, type WinterChallengeProps } from "./types";

export const WinterChallengeRaceUpdate: React.FC<WinterChallengeProps> = ({
  audioSrc,
  proofVideoSrc,
  useProofVideo,
  subRumbleSrc,
  audioDurationSec,
  bakedTailSec,
  complianceHandles,
  complianceTags,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const timeline = useMemo(
    () => buildTimelineFromAudio(audioDurationSec, bakedTailSec, fps),
    [audioDurationSec, bakedTailSec, fps]
  );

  const activeScene = timeline.scenes.find(
    (s) => frame >= s.startFrame && frame < s.endFrame
  );
  const inClosingWindow = frame >= timeline.speechEndFrame;
  const isSilence =
    !inClosingWindow && (activeScene ? activeScene.mood === "SILENCE" : false);
  const isIvory = !inClosingWindow && activeScene?.mood === "SOCRATIC";
  const complianceDuration = Math.max(
    1,
    timeline.totalFrames - timeline.complianceStartFrame
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#000000", overflow: "hidden" }}>
      <Audio src={staticFile(audioSrc)} volume={1} />

      {subRumbleSrc &&
        timeline.scenes
          .filter((s) => s.mood === "HIT")
          .map((s) => (
            <Sequence
              key={`sfx-${s.id}`}
              from={s.startFrame}
              durationInFrames={Math.min(48, s.endFrame - s.startFrame)}
            >
              <Audio src={staticFile(subRumbleSrc)} volume={0.22} />
            </Sequence>
          ))}

      <CinemaChrome isSilence={isSilence} isIvory={isIvory} />

      {timeline.scenes.map((scene) => {
        const dur = Math.max(1, scene.endFrame - scene.startFrame);
        if (scene.mood === "SILENCE") {
          return null;
        }
        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={dur}
          >
            {scene.mood === "HIT" && (
              <HitScene
                label={scene.label}
                kicker={scene.kicker}
                headline={scene.headline}
                durationFrames={dur}
                jitter={scene.jitter}
              />
            )}
            {scene.mood === "SOCRATIC" && (
              <SocraticScene
                label={scene.label}
                kicker={scene.kicker}
                headline={scene.headline}
                durationFrames={dur}
              />
            )}
            {scene.mood === "PROOF" && (
              <ProofScene
                label={scene.label}
                kicker={scene.kicker}
                headline={scene.headline}
                durationFrames={dur}
                proofVideoSrc={proofVideoSrc}
                useProofVideo={useProofVideo}
              />
            )}
            {scene.mood === "END" && (
              <UnresolvedEndScene
                label={scene.label}
                kicker={scene.kicker}
                headline={scene.headline}
                durationFrames={dur}
              />
            )}
          </Sequence>
        );
      })}

      <SubtitlesOverlay
        frame={frame}
        scenes={timeline.scenes}
        complianceStartFrame={timeline.complianceStartFrame}
      />

      <Sequence
        from={timeline.complianceStartFrame}
        durationInFrames={complianceDuration}
      >
        <ComplianceCard
          handles={complianceHandles}
          tags={complianceTags}
          durationFrames={complianceDuration}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
