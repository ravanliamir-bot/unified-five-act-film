import React from "react";
import { Composition, CalculateMetadataFunction, staticFile } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { WinterChallengeRaceUpdate } from "./WinterChallengeRaceUpdate";
import {
  DEFAULT_AUDIO_DURATION_SEC,
  FPS,
  HEIGHT,
  WIDTH,
  type WinterChallengeProps,
  buildTimelineFromAudio,
} from "./types";

const DEFAULT_PROPS: WinterChallengeProps = {
  audioSrc: "audio/race_update_master.wav",
  proofVideoSrc: "proof/tokenpocket_overflow_screenrec.mp4",
  useProofVideo: false,
  subRumbleSrc: "audio/sub_rumble.wav",
  audioDurationSec: DEFAULT_AUDIO_DURATION_SEC,
  bakedTailSec: 2.0,
  complianceHandles: "@SuperteamVN  @solana",
  complianceTags: "#WinterChallenge  #RaceUpdates",
};

const calculateMetadata: CalculateMetadataFunction<WinterChallengeProps> = async ({
  props,
}) => {
  let measuredSec = props.audioDurationSec || DEFAULT_AUDIO_DURATION_SEC;
  try {
    const probed = await getAudioDurationInSeconds(staticFile(props.audioSrc));
    if (Number.isFinite(probed) && probed > 1) {
      measuredSec = Math.max(probed, props.audioDurationSec || 0);
    }
  } catch {
    // Fall back to ffprobe-injected audioDurationSec when local audio is absent
  }

  const timeline = buildTimelineFromAudio(measuredSec, props.bakedTailSec, FPS);
  return {
    durationInFrames: timeline.totalFrames,
    fps: FPS,
    width: WIDTH,
    height: HEIGHT,
    props: {
      ...props,
      audioDurationSec: measuredSec,
    },
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="WinterChallengeRaceUpdate"
      component={WinterChallengeRaceUpdate}
      durationInFrames={buildTimelineFromAudio(DEFAULT_AUDIO_DURATION_SEC, 2.0, FPS).totalFrames}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={calculateMetadata}
    />
  );
};
