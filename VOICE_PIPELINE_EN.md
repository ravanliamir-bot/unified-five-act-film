# English Voiceover Pipeline (Google Gemini TTS `Iapetus` → RVC `HMK_v3`)

This repository uses a locked **GitHub Actions** pipeline to generate English narration in Hamid's own voice using **Google Gemini TTS (`Iapetus`)** passed through **RVC `HMK_v3`**, followed by the **V3.2 Studio Mic Presence** mastering chain.

> **Hard Rule:** Fish Audio is strictly **forbidden** across all workflows (Persian and English). Always use **Google Gemini TTS (`Iapetus`) + RVC `HMK_v3`** on GitHub Actions.

## Architecture

1. **Google Gemini TTS (`gemini-2.5-flash-preview-tts`)**
   - Prebuilt character voice locked to `Iapetus` (`en-US`).
   - Outputs 24 kHz mono `s16le` PCM.
2. **Pre-filter (FFmpeg)**
   - `highpass=f=75,lowpass=f=11000` to keep the vocal band clean before RVC conversion.
3. **RVC `HMK_v3` Inference (GitHub Actions Ubuntu Runner)**
   - Model archive downloaded automatically by `scripts/bootstrap_rvc.sh` from the public release asset:
     `https://github.com/ravanliamir-bot/hmk-reels-engine/releases/download/voice-models/HMK_v3_model.zip`
   - Contains `HMK_v3.pth` + `HMK_v3.index` (40 kHz v2 RMVPE).
   - Settings: `f0_method=rmvpe`, `index_rate=0.70`, `filter_radius=3`, `protect=0.33`, `rms_mix_rate=0.25`, `pitch=0`.
   - Fails loudly if `HMK_v3` is missing (never silently falls back to raw TTS).
4. **V3.2 Studio Mic Mastering & Act 6 Alignment**
   - Trims leading/trailing silence and gently fits speech into Act 6 (`18.0s–30.0s`).
   - Applies:
     `highpass=f=75,equalizer=f=180:width_type=o:width=1.2:g=2.5,equalizer=f=420:width_type=o:width=1.2:g=-1.5,equalizer=f=3200:width_type=o:width=1.2:g=2.0,lowpass=f=14500,acompressor=threshold=-18dB:ratio=3:attack=8:release=80:makeup=3,loudnorm=I=-13:TP=-1.2:LRA=9`
   - Muxes cleanly onto the 30s rendered Remotion videos at `18000ms` (`adelay=18000|18000,apad=whole_dur=30`).

## Required Repository Secret

Add this secret before dispatching the workflow:
- **Path:** `Settings` → `Secrets and variables` → `Actions` → `New repository secret`
- **Name:** `GEMINI_API_KEY`

## Running the Workflow

1. Go to **Actions** → **English Voiceover + RVC HMK_v3 + Render**.
2. Click **Run workflow** on branch `main`.
3. Choose `variant`: `both`, `tokenpocket`, or `transit` (optionally edit the English Act 6 narration).
4. Download the artifacts (`unified-five-act-en-hmk-v3-*`), containing:
   - `tokenpocket-hmk-v3.mp4`
   - `transit-hmk-v3.mp4`
   - `*_master.wav`
   - `qa_report.txt`
