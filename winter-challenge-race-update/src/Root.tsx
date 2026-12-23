import React from 'react';
import { Composition, staticFile } from 'remotion';
import { getAudioDurationInSeconds } from '@remotion/media-utils';
import { WinterChallengeRaceUpdate } from './WinterChallengeRaceUpdate';
import {
  BASE_DURATION_FRAMES,
  FPS,
  HEIGHT,
  WIDTH,
  WinterChallengeProps,
} from './types';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition<any, WinterChallengeProps>
      id="WinterChallengeRaceUpdate"
      component={WinterChallengeRaceUpdate}
      durationInFrames={BASE_DURATION_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{
        audioSrc: 'audio/race_update_master.wav',
        proofVideoSrc: 'proof/tokenpocket_overflow_screenrec.mp4',
        useProofVideo: false,
        subRumbleSrc: 'sfx/sub_rumble_hit.wav',
        audioDurationSec: 80.0,
      }}
      calculateMetadata={async ({ props }) => {
        try {
          if (props.audioSrc) {
            const measuredSec = await getAudioDurationInSeconds(staticFile(props.audioSrc));
            const dynamicFrames = Math.max(BASE_DURATION_FRAMES, Math.ceil(measuredSec * FPS));
            return {
              durationInFrames: dynamicFrames,
              props: {
                ...props,
                audioDurationSec: measuredSec,
              },
            };
          }
        } catch {
          // Graceful fallback when audio file has not yet been dropped into public/audio/.
        }
        return {
          durationInFrames: BASE_DURATION_FRAMES,
          props,
        };
      }}
    />
  );
};
