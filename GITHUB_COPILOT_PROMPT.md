# GitHub Copilot / VS Code / Cursor Prompt — Unified 5-in-1 Silent Psychological Film

Copy and paste the prompt below directly into Copilot Chat, Cursor Composer, or VS Code Agent mode inside your existing Remotion project:

```text
Integrate the unified 5-in-1 silent psychological film (1080×1920, 30fps, 540 frames, zero text, zero audio, zero external assets) into this existing Remotion project without touching unrelated files.

Do these exact steps:
1. Detect the Remotion source folder (`src/remotion/` if it exists, otherwise `src/`).
2. Add `UnifiedFiveActFilm.tsx` there verbatim. Keep it deterministic (`useCurrentFrame` only — no `Math.random()`, no `Date.now()`, no CSS transitions, no external assets).
3. Update `Root.tsx` (or register inside the existing root component without removing existing compositions) to register two compositions:
   - `UnifiedFiveActTokenPocket` (`width={1080}`, `height={1920}`, `fps={30}`, `durationInFrames={540}`, `defaultProps={{ variant: "tokenpocket" }}`)
   - `UnifiedFiveActTransit` (`width={1080}`, `height={1920}`, `fps={30}`, `durationInFrames={540}`, `defaultProps={{ variant: "transit" }}`)
4. Run TypeScript verification:
   npx tsc --noEmit
   Fix any strict-mode type errors without adding `any` or disabling checks.
5. Render both silent MP4 files:
   npx remotion render UnifiedFiveActTokenPocket out/unified-tokenpocket.mp4
   npx remotion render UnifiedFiveActTransit out/unified-transit.mp4
6. Verify both outputs with ffprobe (must report 1080x1920, 30fps, 18.0s duration, 540 frames, no audio stream):
   ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames,duration -of default=noprint_wrappers=1 out/unified-tokenpocket.mp4
   ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames,duration -of default=noprint_wrappers=1 out/unified-transit.mp4
7. Report the exact file paths and ffprobe metrics. Do not modify unrelated files.
```
