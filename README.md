# Unified 5-in-1 Silent Psychological Film

Zero-text, zero-audio, deterministic Remotion project (`1080×1920`, `30fps`, `540 frames`, `18.0s`). One shared component renders both `TokenPocket` and `Transit` variants.

## Structure

- `src/UnifiedFiveActFilm.tsx` — 5-act deterministic SVG film (`variant: "tokenpocket" | "transit"`, optional `customEndMark`)
- `src/Root.tsx` — Registers `UnifiedFiveActTokenPocket` and `UnifiedFiveActTransit`
- `src/index.ts` — Remotion entry (`registerRoot(RemotionRoot)`)
- `preview/UnifiedFiveActPreview.html` — Standalone interactive HTML/Canvas preview with play/pause, scrubber, variant toggle, and copyable code drawer
- `GITHUB_COPILOT_PROMPT.md` — Copy-ready prompt for GitHub Copilot / Cursor / VS Code Agent mode

## Setup & Render

1. Install dependencies:
   ```bash
   npm install
   ```
2. Type-check:
   ```bash
   npx tsc --noEmit
   ```
3. Render both MP4s:
   ```bash
   npx remotion render UnifiedFiveActTokenPocket out/tokenpocket.mp4
   npx remotion render UnifiedFiveActTransit out/transit.mp4
   ```
4. Verify with `ffprobe` (expect `1080x1920`, `30/1`, `540` frames, `18.0s`):
   ```bash
   ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames,duration -of default=noprint_wrappers=1 out/tokenpocket.mp4
   ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames,duration -of default=noprint_wrappers=1 out/transit.mp4
   ```

## Push to GitHub

1. Create an empty GitHub repository, then run:
   ```bash
   git init && git add . && git commit -m "feat: add 5-in-1 silent psychological Remotion film" && git remote add origin https://github.com/<your-username>/<your-repo>.git && git branch -M main && git push -u origin main
   ```
