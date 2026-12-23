/**
 * Locked production config for the proven 30s dark-psychology template
 * (matches shipped transit-charon.mp4 and tokenpocket-charon.mp4).
 *
 * Permanent rules:
 * 1. Audio-length guard: voiceover MUST stay <= 26.0s for a 30.0s video
 *    so the closing compliance card holds cleanly with a 4.0s buffer
 *    and zero bleed or cutoff.
 * 2. Output standardized at 30fps, -13 LUFS, burned-in English subtitles.
 */
export const TEMPLATE_CONFIG = {
  fps: 30,
  width: 1080,
  height: 1920,
  totalDurationSec: 30,
  totalFrames: 900,
  maxVoiceoverSec: 26,
  closingComplianceBufferSec: 4,
  targetLoudnessLufs: -13,
  burnedInEnglishSubtitles: true,
} as const;

export function assertVoiceoverWithinGuard(voiceoverDurationSec: number): void {
  if (!Number.isFinite(voiceoverDurationSec) || voiceoverDurationSec < 0) {
    throw new Error(`Invalid voiceover duration: ${voiceoverDurationSec}s`);
  }
  if (voiceoverDurationSec > TEMPLATE_CONFIG.maxVoiceoverSec) {
    throw new Error(
      `Voiceover length guard failed: ${voiceoverDurationSec.toFixed(2)}s exceeds max ${TEMPLATE_CONFIG.maxVoiceoverSec}s (4s closing compliance buffer required).`
    );
  }
}
