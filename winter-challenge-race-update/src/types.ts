export type VocalState = 'A' | 'B' | 'C' | 'D' | 'SILENCE';

export interface SceneWindow {
  id: string;
  startFrame: number;
  endFrame: number;
  state: VocalState;
  label: string;
}

export interface SubtitleCue {
  id: string;
  startFrame: number;
  endFrame: number;
  state: Exclude<VocalState, 'SILENCE'>;
  text: string;
}

export type WinterChallengeProps = {
  /** Path inside public/ for the mastered -13 LUFS narration WAV */
  audioSrc: string;
  /** Optional path inside public/ for raw screen recording proof video */
  proofVideoSrc?: string;
  /** When true, attempts to render <OffthreadVideo>; set false to force animated waveform fallback */
  useProofVideo: boolean;
  /** Subtle low-frequency sub-rumble SFX played ONLY during State A Hit scenes */
  subRumbleSrc?: string;
  /** Mastered audio duration measured by calculateMetadata (seconds) */
  audioDurationSec: number;
};

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const BASE_DURATION_FRAMES = 2400; // 80.0s exact at 30fps

export const PALETTE = {
  void: '#050507',
  hitText: '#F4F4F5',
  hitMuted: 'rgba(244, 244, 245, 0.20)',
  hitGhost: 'rgba(244, 244, 245, 0.14)',
  socraticIvory: '#EAE2D3',
  socraticDivider: '#2C2A27',
  proofBorder: '#24242A',
  proofGlass: 'rgba(14, 14, 18, 0.88)',
  proofRed: '#D94848',
  endText: '#B8B8C2',
  metaMuted: '#6E6E77',
  glitchRed: '#E5484D',
  glitchCyan: '#58C4DC',
} as const;

export const SCENES: SceneWindow[] = [
  { id: 'hit-1', startFrame: 0, endFrame: 210, state: 'A', label: 'HIT 1' },
  { id: 'hit-2', startFrame: 210, endFrame: 450, state: 'A', label: 'HIT 2' },
  { id: 'silence-1', startFrame: 450, endFrame: 480, state: 'SILENCE', label: 'HARD SILENCE 1' },
  { id: 'socratic-1', startFrame: 480, endFrame: 660, state: 'B', label: 'SOCRATIC Q1' },
  { id: 'hit-3', startFrame: 660, endFrame: 870, state: 'A', label: 'HIT 3' },
  { id: 'hit-4', startFrame: 870, endFrame: 1080, state: 'A', label: 'HIT 4' },
  { id: 'hit-5', startFrame: 1080, endFrame: 1290, state: 'A', label: 'HIT 5' },
  { id: 'silence-2', startFrame: 1290, endFrame: 1326, state: 'SILENCE', label: 'HARD SILENCE 2' },
  { id: 'socratic-2', startFrame: 1326, endFrame: 1500, state: 'B', label: 'SOCRATIC Q2' },
  { id: 'proof', startFrame: 1500, endFrame: 2070, state: 'C', label: 'FRAGMENTED PROOF' },
  { id: 'silence-3', startFrame: 2070, endFrame: 2100, state: 'SILENCE', label: 'HARD SILENCE 3' },
  { id: 'end-open', startFrame: 2100, endFrame: 2340, state: 'D', label: 'UNRESOLVED END' },
  { id: 'end-black', startFrame: 2340, endFrame: 2400, state: 'SILENCE', label: 'DEAD BLACK' },
];

export const SUBTITLE_CUES: SubtitleCue[] = [
  {
    id: 'sub-01',
    startFrame: 0,
    endFrame: 210,
    state: 'A',
    text: '"Not ready yet." Oh, adorable. You\'re still protecting that sacred museum piece in your head where nobody can laugh at it.',
  },
  {
    id: 'sub-02',
    startFrame: 210,
    endFrame: 450,
    state: 'A',
    text: "As long as it rots on localhost, you're still a genius in theory. The second you ship, you become measurable. You become painfully ordinary.",
  },
  {
    id: 'sub-03',
    startFrame: 480,
    endFrame: 660,
    state: 'B',
    text: "Wait. If you actually let something ordinary leave your hands today... what's the exact worst thing that happens to who you are?",
  },
  {
    id: 'sub-04',
    startFrame: 660,
    endFrame: 870,
    state: 'A',
    text: "You don't even hate failing. You're terrified of being caught trying with no armor on.",
  },
  {
    id: 'sub-05',
    startFrame: 870,
    endFrame: 1080,
    state: 'A',
    text: 'Every "one more tweak" is just a desperate bribe so strangers won\'t confirm the ugliest thought you already have about yourself.',
  },
  {
    id: 'sub-06',
    startFrame: 1080,
    endFrame: 1290,
    state: 'A',
    text: "Go ahead, blame the tool, delete the draft, pretend you never even cared. You're not protecting your standards. You're hiding your shaking hands.",
  },
  {
    id: 'sub-07',
    startFrame: 1326,
    endFrame: 1500,
    state: 'B',
    text: "Hold on. Who are you actually trying to protect right now—the work... or the version of you that can't bear to look unfinished?",
  },
  {
    id: 'sub-08',
    startFrame: 1500,
    endFrame: 2070,
    state: 'C',
    text: "Look at this mess from my own week. Thirty-three seconds of audio slammed into a thirty-second video. It bled straight over my own cards. Chopped the last line right off. My first instinct? Kill the file. Wipe the trace. Say I'll redo it when I'm in the mood. Maybe I will redo it. Maybe I won't. I don't even know if leaving this cut up is brave or just embarrassing.",
  },
  {
    id: 'sub-09',
    startFrame: 2100,
    endFrame: 2340,
    state: 'D',
    text: "Funny how hard it is to tell the difference... between waiting until it's good... and waiting until nobody's watching.",
  },
];

export const STRESS_WORDS = ['localhost', 'ordinary', 'bribe', 'shaking hands'] as const;
