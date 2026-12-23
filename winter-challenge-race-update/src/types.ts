export type SceneMood = "HIT" | "SOCRATIC" | "PROOF" | "END" | "SILENCE";

export type WinterChallengeProps = {
  audioSrc: string;
  proofVideoSrc?: string;
  useProofVideo: boolean;
  subRumbleSrc?: string;
  audioDurationSec: number;
  bakedTailSec: number;
  complianceHandles: string;
  complianceTags: string;
};

export interface SceneSegment {
  id: string;
  mood: SceneMood;
  label: string;
  startFrame: number;
  endFrame: number;
  kicker?: string;
  headline?: string;
  jitter?: boolean;
  subtitle?: string;
}

export interface TimelinePlan {
  fps: number;
  speechEndFrame: number;
  audioEndFrame: number;
  complianceStartFrame: number;
  totalFrames: number;
  scenes: SceneSegment[];
}

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const MIN_CLOSING_HOLD_SEC = 2.6;
export const DEFAULT_AUDIO_DURATION_SEC = 80.0;

export const PALETTE = {
  void: "#050507",
  surface: "#0C0C10",
  surfaceBorder: "rgba(244, 244, 245, 0.11)",
  textPrimary: "#F4F4F5",
  textSecondary: "#B6B6C0",
  metaMuted: "#8A8A94",
  hairline: "rgba(244, 244, 245, 0.16)",
  ivory: "#EAE2D3",
  ivoryInk: "#151412",
  ivoryMuted: "#4E4942",
  ivoryRule: "rgba(21, 20, 18, 0.22)",
  proofAlert: "#C94A4A",
} as const;

export const FONT_STACK =
  '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
export const MONO_STACK =
  '"JetBrains Mono", "SFMono-Regular", Menlo, Monaco, Consolas, monospace';

interface RawBeat {
  id: string;
  mood: SceneMood;
  label: string;
  weight: number;
  kicker?: string;
  headline?: string;
  jitter?: boolean;
  subtitle?: string;
}

const NARRATIVE_BEATS: RawBeat[] = [
  {
    id: "hit-1",
    mood: "HIT",
    label: "01 / PROTECTION",
    weight: 0.089,
    kicker: "DELIVERY AUDIT",
    headline: "Not ready yet.",
    jitter: true,
    subtitle:
      "\"Not ready yet.\" Oh, adorable. You're still protecting that sacred museum piece in your head where nobody can laugh at it.",
  },
  {
    id: "hit-2",
    mood: "HIT",
    label: "02 / LOCALHOST",
    weight: 0.102,
    kicker: "THE ILLUSION",
    headline: "Painfully ordinary.",
    jitter: true,
    subtitle:
      "As long as it rots on localhost, you're still a genius in theory. The second you ship, you become measurable. You become painfully ordinary.",
  },
  { id: "silence-1", mood: "SILENCE", label: "SILENCE 1", weight: 0.015 },
  {
    id: "socratic-1",
    mood: "SOCRATIC",
    label: "REFLECTION I",
    weight: 0.082,
    kicker: "PAUSE",
    headline: "What's the exact worst thing that happens to who you are?",
    subtitle:
      "Wait. If you actually let something ordinary leave your hands today... what's the exact worst thing that happens to who you are?",
  },
  {
    id: "hit-3",
    mood: "HIT",
    label: "03 / EXPOSURE",
    weight: 0.085,
    kicker: "NO ARMOR",
    headline: "Caught trying.",
    jitter: true,
    subtitle:
      "You don't even hate failing. You're terrified of being caught trying with no armor on.",
  },
  {
    id: "hit-4",
    mood: "HIT",
    label: "04 / BRIBE",
    weight: 0.09,
    kicker: "PERFECTIONISM",
    headline: "One more tweak.",
    jitter: true,
    subtitle:
      "Every \"one more tweak\" is just a desperate bribe so strangers won't confirm the ugliest thought you already have about yourself.",
  },
  {
    id: "hit-5",
    mood: "HIT",
    label: "05 / HANDS",
    weight: 0.088,
    kicker: "VERDICT",
    headline: "Shaking hands.",
    jitter: true,
    subtitle:
      "Go ahead, blame the tool, delete the draft, pretend you never even cared. You're not protecting your standards. You're hiding your shaking hands.",
  },
  { id: "silence-2", mood: "SILENCE", label: "SILENCE 2", weight: 0.018 },
  {
    id: "socratic-2",
    mood: "SOCRATIC",
    label: "REFLECTION II",
    weight: 0.08,
    kicker: "QUESTION",
    headline: "The work — or the version of you that can't look unfinished?",
    subtitle:
      "Hold on. Who are you actually trying to protect right now—the work... or the version of you that can't bear to look unfinished?",
  },
  {
    id: "proof-1",
    mood: "PROOF",
    label: "06 / RECEIPT",
    weight: 0.242,
    kicker: "TOKENPOCKET BUILD POSTMORTEM",
    headline: "33.0s audio clipped to 30.0s.",
    subtitle:
      "Look at this mess from my own week. Thirty-three seconds of audio slammed into a thirty-second video. It bled straight over my own cards. Chopped the last line right off. My first instinct? Kill the file. Wipe the trace. Say I'll redo it when I'm in the mood. Maybe I will redo it. Maybe I won't. I don't even know if leaving this cut up is brave or just embarrassing.",
  },
  { id: "silence-3", mood: "SILENCE", label: "SILENCE 3", weight: 0.014 },
  {
    id: "end-open",
    mood: "END",
    label: "07 / OPEN END",
    weight: 0.095,
    kicker: "UNRESOLVED",
    headline: "Waiting until it's good — or until nobody's watching.",
    subtitle:
      "Funny how hard it is to tell the difference... between waiting until it's good... and waiting until nobody's watching.",
  },
];

export function buildTimelineFromAudio(
  audioDurationSec: number,
  bakedTailSec: number,
  fps: number = FPS
): TimelinePlan {
  const safeAudioSec = Math.max(12, audioDurationSec);
  const safeSpeechSec = Math.max(10, safeAudioSec - Math.max(0, bakedTailSec));
  const speechEndFrame = Math.round(safeSpeechSec * fps);
  const audioEndFrame = Math.ceil(safeAudioSec * fps);
  const totalFrames = Math.max(
    audioEndFrame + Math.round(0.8 * fps),
    speechEndFrame + Math.ceil(MIN_CLOSING_HOLD_SEC * fps)
  );
  const complianceStartFrame = speechEndFrame + Math.round(0.45 * fps);
  const totalWeight = NARRATIVE_BEATS.reduce((acc, b) => acc + b.weight, 0);

  let cursor = 0;
  const scenes: SceneSegment[] = NARRATIVE_BEATS.map((beat, idx) => {
    const startFrame = cursor;
    const isLast = idx === NARRATIVE_BEATS.length - 1;
    const durationFrames = isLast
      ? Math.max(1, speechEndFrame - startFrame)
      : Math.max(1, Math.round((beat.weight / totalWeight) * speechEndFrame));
    const endFrame = isLast
      ? speechEndFrame
      : Math.min(speechEndFrame, startFrame + durationFrames);
    cursor = endFrame;
    return {
      id: beat.id,
      mood: beat.mood,
      label: beat.label,
      startFrame,
      endFrame,
      kicker: beat.kicker,
      headline: beat.headline,
      jitter: beat.jitter,
      subtitle: beat.subtitle,
    };
  });

  return {
    fps,
    speechEndFrame,
    audioEndFrame,
    complianceStartFrame,
    totalFrames,
    scenes,
  };
}
