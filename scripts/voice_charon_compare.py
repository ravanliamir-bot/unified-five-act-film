#!/usr/bin/env python3
"""
Fast A/B comparison voiceover script (V4 — Two-Voice Contrast + Preserved 0.7s Dead Silence + <=17.2s Lock):
  Google Gemini TTS (prebuilt voice: Charon, en-US) + Two-Voice Style Prompt
    -> Preserves intentional 0.7s dead silence before Part 2 while collapsing accidental >0.8s dead air
    -> Gentle lead-only trim (-55dB, preserves quiet endings completely!)
    -> Exact chained atempo fit so FULL voiceover finishes cleanly by 17.2s (frames 540-900 / 18-30s 100% free)
    -> V3.2 Studio Mic Mastering + post-tempo tail fade (NEVER cuts mid-word!)
    -> Sidechain-ducked mix over V2 30s horror-action score + heavy heartbeat SFX bed.
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

V32_MASTER_FILTER = (
    "highpass=f=75,"
    "equalizer=f=180:width_type=o:width=1.2:g=2.5,"
    "equalizer=f=420:width_type=o:width=1.2:g=-1.5,"
    "equalizer=f=3200:width_type=o:width=1.2:g=2.2,"
    "lowpass=f=14500,"
    "acompressor=threshold=-18dB:ratio=3:attack=8:release=80:makeup=3,"
    "loudnorm=I=-13:TP=-1.2:LRA=9"
)

DEFAULT_TTS_MODEL = "gemini-2.5-flash-preview-tts"


def run(cmd: list[str]) -> None:
    print("RUN:", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True)


def get_audio_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def clean_script_for_tts(text: str) -> str:
    # Keep [acting/pause cues] so Gemini TTS performs the two-voice contrast,
    # just normalize extra whitespace.
    return re.sub(r"\s+", " ", text).strip()


def build_atempo_chain(ratio: float) -> str:
    """Build valid FFmpeg atempo chain for any speedup ratio > 1.0."""
    factors: list[float] = []
    remaining = ratio
    while remaining > 2.0:
        factors.append(2.0)
        remaining /= 2.0
    if remaining > 1.005:
        factors.append(remaining)
    return ",".join(f"atempo={f:.4f}" for f in factors)


def extract_pcm_b64(resp: dict) -> str:
    for cand in resp.get("candidates", []):
        for part in cand.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                return inline["data"]
    raise KeyError(f"No inline audio data in Gemini TTS response: {json.dumps(resp)[:400]}")


def synthesize_gemini_tts(
    text: str,
    out_pcm: Path,
    api_key: str,
    voice_name: str = "Charon",
    style_prompt: str = "",
) -> float:
    script_clean = clean_script_for_tts(text)
    if style_prompt.strip():
        prompt_text = (
            f"Read ONLY the spoken words of the script below using this exact two-voice delivery style. "
            f"NEVER read the Style instructions or ANY text inside [square brackets] aloud — "
            f"treat bracketed tags strictly as silent acting/pause directions. "
            f"Total audio duration MUST be 16 to 17 seconds max.\n\n"
            f"Style:\n{style_prompt.strip()}\n\n"
            f"Script:\n{script_clean}"
        )
    else:
        prompt_text = script_clean

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{DEFAULT_TTS_MODEL}:generateContent?key={api_key}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt_text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": voice_name}
                }
            },
        },
    }
    data_bytes = json.dumps(payload).encode("utf-8")

    last_err = ""
    for attempt in range(4):
        try:
            req = urllib.request.Request(
                url,
                data=data_bytes,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=120) as r:
                resp = json.loads(r.read().decode("utf-8"))
            b64 = extract_pcm_b64(resp)
            pcm_bytes = base64.b64decode(b64)
            out_pcm.parent.mkdir(parents=True, exist_ok=True)
            out_pcm.write_bytes(pcm_bytes)
            dur = len(pcm_bytes) / (24000 * 2)
            print(f"Gemini TTS ({voice_name}, raw no-RVC) saved: {out_pcm} ({dur:.2f}s)", flush=True)
            return dur
        except urllib.error.HTTPError as e:
            err_body = ""
            try:
                err_body = e.read().decode("utf-8", errors="ignore").replace("\n", " ")[:300]
            except Exception:
                pass
            last_err = f"HTTP {e.code}: {err_body}"
            print(f"Gemini TTS attempt {attempt + 1} failed: {last_err}", flush=True)
            if e.code in (429, 500, 503) and attempt < 3:
                time.sleep(20 * (attempt + 1))
            else:
                break
        except Exception as e:
            last_err = f"{type(e).__name__}: {e}"
            print(f"Gemini TTS attempt {attempt + 1} failed: {last_err}", flush=True)
            if attempt < 3:
                time.sleep(15 * (attempt + 1))
            else:
                break

    print(f"::error::Gemini TTS ({voice_name}) failed after retries: {last_err}", file=sys.stderr, flush=True)
    raise RuntimeError(f"Gemini TTS ({voice_name}) failed: {last_err}")


def trim_and_master(raw_pcm: Path, mastered_wav: Path, max_slot_sec: float = 17.2) -> float:
    raw_dur = raw_pcm.stat().st_size / (24000 * 2)
    tight_wav = mastered_wav.parent / f"{mastered_wav.stem}_tight.wav"
    tempo_wav = mastered_wav.parent / f"{mastered_wav.stem}_tempo.wav"

    # Step 1: Trim leading silence (-55dB) and collapse accidental dead air (>0.80s -> 0.68s)
    # so the intentional 0.7s dead silence before Part 2 stays completely intact!
    run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-f",
            "s16le",
            "-ar",
            "24000",
            "-ac",
            "1",
            "-i",
            str(raw_pcm),
            "-af",
            "highpass=f=75,lowpass=f=12000,"
            "silenceremove=start_periods=1:start_duration=0.04:start_threshold=-55dB:"
            "stop_periods=-1:stop_duration=0.80:stop_threshold=-42dB:stop_silence=0.68,"
            "apad=pad_dur=0.25",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(tight_wav),
        ]
    )
    tight_dur = get_audio_duration(tight_wav)
    print(f"Duration after silence tightening: raw={raw_dur:.2f}s -> tight={tight_dur:.2f}s (target <= {max_slot_sec:.2f}s)", flush=True)

    # Step 2: Fit strictly into max_slot_sec using exact chained atempo (NO 1.22 cap!)
    if tight_dur > max_slot_sec:
        ratio = tight_dur / (max_slot_sec - 0.15)
        chain = build_atempo_chain(ratio)
        print(f"Applying atempo chain '{chain}' (ratio={ratio:.3f}) to eliminate Act 6 bleed", flush=True)
        run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(tight_wav),
                "-af",
                chain,
                "-ar",
                "48000",
                "-ac",
                "2",
                str(tempo_wav),
            ]
        )
    else:
        tempo_wav.write_bytes(tight_wav.read_bytes())

    fitted_dur = get_audio_duration(tempo_wav)
    fade_start = max(0.2, fitted_dur - 0.14)

    # Step 3: V3.2 Studio Mic Mastering + tail fade anchored to ACTUAL fitted_dur
    run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(tempo_wav),
            "-af",
            f"{V32_MASTER_FILTER},afade=t=in:st=0:d=0.03,afade=t=out:st={fade_start:.2f}:d=0.14",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(mastered_wav),
        ]
    )
    final_dur = get_audio_duration(mastered_wav)
    print(f"Mastered Charon voice ready: {mastered_wav} (final_dur={final_dur:.2f}s, Act 6 starts at 18.00s)", flush=True)
    if final_dur > 17.75:
        print(f"::warning::Voice duration {final_dur:.2f}s is very close to Act 6 (18.00s)!", flush=True)
    return final_dur


def mux_into_video(
    video_in: Path,
    voice_wav: Path,
    video_out: Path,
    start_ms: int = 250,
    score_wav: Path | None = None,
) -> None:
    if score_wav and score_wav.exists():
        run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(video_in),
                "-i",
                str(voice_wav),
                "-i",
                str(score_wav),
                "-filter_complex",
                f"[1:a]adelay={start_ms}|{start_ms},apad=whole_dur=30.0,atrim=0:30.0,asetpts=PTS-STARTPTS[v_raw];"
                f"[v_raw]asplit=2[v_sc][v_mix];"
                f"[2:a]apad=whole_dur=30.0,atrim=0:30.0,asetpts=PTS-STARTPTS,volume=0.80[s_raw];"
                f"[s_raw][v_sc]sidechaincompress=threshold=0.04:ratio=3:attack=25:release=320[s_duck];"
                f"[s_duck][v_mix]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0,"
                f"afade=t=out:st=29.15:d=0.85,alimiter=limit=0.95[aout]",
                "-map",
                "0:v:0",
                "-map",
                "[aout]",
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-ar",
                "48000",
                "-t",
                "30.0",
                "-movflags",
                "+faststart",
                str(video_out),
            ]
        )
    else:
        run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(video_in),
                "-i",
                str(voice_wav),
                "-filter_complex",
                f"[1:a]adelay={start_ms}|{start_ms},apad=whole_dur=30.0,atrim=0:30.0,"
                f"afade=t=out:st=29.15:d=0.85[aout]",
                "-map",
                "0:v:0",
                "-map",
                "[aout]",
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-ar",
                "48000",
                "-t",
                "30.0",
                "-movflags",
                "+faststart",
                str(video_out),
            ]
        )
    print(f"Muxed Charon video ready: {video_out}", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Gemini TTS Charon V4 two-voice contrast (<=17.2s strict)")
    parser.add_argument("--variant", required=True, choices=["tokenpocket", "transit"])
    parser.add_argument("--voice-name", default="Charon")
    parser.add_argument("--style-prompt", default="")
    parser.add_argument("--text", required=True)
    parser.add_argument("--out-dir", default="out/voice_charon_compare")
    parser.add_argument("--score-wav", help="Optional 30s horror-action score + heavy heartbeat SFX WAV")
    parser.add_argument("--video-in", help="Optional silent 30s MP4")
    parser.add_argument("--video-out", help="Optional output MP4")
    parser.add_argument("--start-ms", type=int, default=250)
    parser.add_argument("--max-slot-sec", type=float, default=17.2)
    parser.add_argument("--tts-only", action="store_true", help="Only synthesize & master voice WAV (skip mux)")
    parser.add_argument("--mux-only", action="store_true", help="Only mux existing mastered WAV into video")
    args = parser.parse_args()

    out_dir = Path(args.out_dir) / args.variant
    out_dir.mkdir(parents=True, exist_ok=True)
    raw_pcm = out_dir / f"{args.variant}_{args.voice_name.lower()}_raw.pcm"
    mastered_wav = out_dir / f"{args.variant}_{args.voice_name.lower()}_master.wav"

    if not args.mux_only:
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            print("::error::Missing GEMINI_API_KEY secret", file=sys.stderr, flush=True)
            sys.exit(1)
        synthesize_gemini_tts(
            args.text,
            raw_pcm,
            api_key=api_key,
            voice_name=args.voice_name,
            style_prompt=args.style_prompt,
        )
        trim_and_master(raw_pcm, mastered_wav, max_slot_sec=args.max_slot_sec)

    if not args.tts_only and args.video_in and args.video_out:
        score_path = Path(args.score_wav) if args.score_wav else None
        mux_into_video(
            Path(args.video_in),
            mastered_wav,
            Path(args.video_out),
            start_ms=args.start_ms,
            score_wav=score_path,
        )


if __name__ == "__main__":
    main()
