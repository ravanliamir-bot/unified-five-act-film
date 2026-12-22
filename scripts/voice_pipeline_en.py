#!/usr/bin/env python3
"""
English Voiceover Pipeline for unified-five-act-film (GitHub Actions Standard).

Locked Pipeline (NO Fish Audio — strictly forbidden):
  Google Gemini TTS (prebuilt character voice: Iapetus, en-US)
    -> FFmpeg pre-filter (highpass=75Hz, lowpass=11kHz)
    -> RVC HMK_v3 inference (rmvpe, index_rate=0.70, filter_radius=3, protect=0.33, pitch=0)
    -> V3.2 Studio Mic Presence Mastering Chain (loudnorm I=-13, TP=-1.2, LRA=9)
    -> Optional timing fit & mux into Act 6 (18.0s - 30.0s) of rendered 30s MP4
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

V32_MASTER_FILTER = (
    "highpass=f=75,"
    "equalizer=f=180:width_type=o:width=1.2:g=2.5,"
    "equalizer=f=420:width_type=o:width=1.2:g=-1.5,"
    "equalizer=f=3200:width_type=o:width=1.2:g=2.0,"
    "lowpass=f=14500,"
    "acompressor=threshold=-18dB:ratio=3:attack=8:release=80:makeup=3,"
    "loudnorm=I=-13:TP=-1.2:LRA=9"
)

LOCKED_VOICE_NAME = "Iapetus"
DEFAULT_TTS_MODEL = "gemini-2.5-flash-preview-tts"


def run(cmd: list[str], cwd: Path | None = None, env: dict[str, str] | None = None) -> None:
    print("RUN:", " ".join(cmd), flush=True)
    subprocess.run(cmd, cwd=str(cwd) if cwd else None, env=env, check=True)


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


def synthesize_gemini_tts(text: str, out_pcm: Path, api_key: str, voice_name: str = LOCKED_VOICE_NAME) -> float:
    """Call Google Gemini TTS API with locked prebuilt voice Iapetus and save raw 24kHz s16le PCM."""
    if voice_name != LOCKED_VOICE_NAME:
        raise ValueError(f"Voice is locked to '{LOCKED_VOICE_NAME}'; got '{voice_name}'")

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{DEFAULT_TTS_MODEL}:generateContent?key={api_key}"
    )
    payload = {
        "contents": [{"parts": [{"text": text.strip()}]}],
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

    resp = None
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
            break
        except urllib.error.HTTPError as e:
            err_body = ""
            try:
                err_body = e.read().decode("utf-8", errors="ignore")[:300]
            except Exception:
                pass
            print(f"Gemini TTS attempt {attempt + 1} HTTP {e.code}: {err_body}", flush=True)
            if e.code in (429, 500, 503) and attempt < 3:
                time.sleep(15 * (attempt + 1))
            else:
                raise
        except Exception as e:
            print(f"Gemini TTS attempt {attempt + 1} error: {e}", flush=True)
            if attempt < 3:
                time.sleep(10 * (attempt + 1))
            else:
                raise

    if not resp:
        raise RuntimeError("Empty response from Gemini TTS")

    b64 = resp["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]
    pcm_bytes = base64.b64decode(b64)
    out_pcm.parent.mkdir(parents=True, exist_ok=True)
    out_pcm.write_bytes(pcm_bytes)
    dur = len(pcm_bytes) / (24000 * 2)
    print(f"Gemini TTS ({voice_name}) saved: {out_pcm} ({dur:.2f}s)", flush=True)
    return dur


def locate_model_files(model_dir: Path, model_name: str) -> tuple[Path, Path | None]:
    model_dir.mkdir(parents=True, exist_ok=True)
    pths = list(model_dir.rglob(f"{model_name}*.pth"))
    if not pths:
        for zpath in model_dir.glob("*.zip"):
            print(f"Extracting {zpath} ...", flush=True)
            with zipfile.ZipFile(zpath, "r") as zf:
                zf.extractall(model_dir)
        pths = list(model_dir.rglob(f"{model_name}*.pth")) or list(model_dir.rglob("*.pth"))

    if not pths:
        raise FileNotFoundError(f"No .pth model found for {model_name} in {model_dir}")

    pth_path = pths[0].resolve()
    indexes = list(model_dir.rglob(f"{model_name}*.index")) or list(model_dir.rglob("*.index"))
    index_path = indexes[0].resolve() if indexes else None
    return pth_path, index_path


def run_rvc_inference(
    input_wav: Path,
    output_wav: Path,
    rvc_repo: Path,
    rvc_python: Path,
    pth_path: Path,
    index_path: Path | None,
    f0_method: str,
    index_rate: float,
    filter_radius: int,
    protect: float,
    f0_up_key: int,
) -> None:
    env = os.environ.copy()
    env["weight_root"] = str(pth_path.parent)
    env["index_root"] = str(index_path.parent if index_path else pth_path.parent)
    env["outside_index_root"] = str(index_path.parent if index_path else pth_path.parent)
    env["rmvpe_root"] = str((rvc_repo / "assets" / "rmvpe").resolve())
    env["PYTHONPATH"] = str(rvc_repo.resolve()) + (
        os.pathsep + env["PYTHONPATH"] if env.get("PYTHONPATH") else ""
    )

    official_cli = rvc_repo / "infer" / "cli.py"
    if not official_cli.exists():
        raise FileNotFoundError(f"Official RVC CLI not found: {official_cli}")

    cmd = [
        str(rvc_python.resolve()),
        "-m",
        "infer.cli",
        "--model",
        str(pth_path.resolve()),
        "--input",
        str(input_wav.resolve()),
        "--output",
        str(output_wav.resolve()),
        "--pitch",
        str(f0_up_key),
        "--f0-method",
        f0_method,
        "--index-rate",
        str(index_rate if index_path else 0),
        "--filter-radius",
        str(filter_radius),
        "--resample-sr",
        "0",
        "--rms-mix-rate",
        "0.25",
        "--protect",
        str(protect),
        "--overwrite",
    ]
    if index_path:
        cmd.extend(["--index", str(index_path.resolve())])

    run(cmd, cwd=rvc_repo, env=env)


def trim_and_master(rvc_wav: Path, mastered_wav: Path, max_slot_sec: float = 11.6) -> float:
    trimmed = mastered_wav.parent / f"{mastered_wav.stem}_trimmed.wav"
    run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(rvc_wav),
            "-af",
            "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-40dB,"
            "areverse,"
            "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-40dB,"
            "areverse,"
            "apad=pad_dur=0.06",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(trimmed),
        ]
    )
    dur = get_audio_duration(trimmed)
    tempo_filter = ""
    if dur > max_slot_sec:
        ratio = min(1.22, dur / max_slot_sec)
        tempo_filter = f"atempo={ratio:.3f},"
        print(f"Applying gentle atempo={ratio:.3f} to fit {dur:.2f}s into {max_slot_sec:.2f}s slot", flush=True)

    run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(trimmed),
            "-af",
            f"{tempo_filter}{V32_MASTER_FILTER}",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(mastered_wav),
        ]
    )
    final_dur = get_audio_duration(mastered_wav)
    print(f"Mastered voice ready: {mastered_wav} ({final_dur:.2f}s)", flush=True)
    return final_dur


def mux_into_act6(video_in: Path, voice_wav: Path, video_out: Path, start_ms: int = 18000) -> None:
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
            f"[1:a]adelay={start_ms}|{start_ms},apad=whole_dur=30[aout]",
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
            "30",
            "-movflags",
            "+faststart",
            str(video_out),
        ]
    )
    print(f"Muxed video ready: {video_out}", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="English Google Gemini TTS (Iapetus) + RVC HMK_v3 + V3.2 Mastering Pipeline"
    )
    parser.add_argument("--text", required=True, help="English narration script for Act 6")
    parser.add_argument("--variant", required=True, choices=["tokenpocket", "transit"])
    parser.add_argument("--out-dir", default="out/voice_en")
    parser.add_argument("--video-in", help="Optional silent 30s MP4 to mux voice into at 18.0s")
    parser.add_argument("--video-out", help="Optional output voiced MP4 path")
    parser.add_argument("--rvc-repo", default=os.environ.get("HMK_RVC_REPO", "./rvc_repo"))
    parser.add_argument("--rvc-venv", default=os.environ.get("HMK_RVC_VENV", "./rvc_infer_env"))
    parser.add_argument("--model-dir", default=os.environ.get("HMK_MODEL_DIR", "./downloads/rvc_model_v3"))
    parser.add_argument("--model-name", default=os.environ.get("HMK_MODEL_NAME", "HMK_v3"))
    parser.add_argument("--f0-method", default="rmvpe")
    parser.add_argument("--index-rate", type=float, default=0.70)
    parser.add_argument("--filter-radius", type=int, default=3)
    parser.add_argument("--protect", type=float, default=0.33)
    parser.add_argument("--f0-up-key", type=int, default=0)
    parser.add_argument("--start-ms", type=int, default=18000)
    args = parser.parse_args()

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("::error::Missing GEMINI_API_KEY secret for Google Gemini TTS (Iapetus)", file=sys.stderr)
        sys.exit(1)

    out_dir = Path(args.out_dir) / args.variant
    out_dir.mkdir(parents=True, exist_ok=True)

    raw_pcm = out_dir / f"{args.variant}_iapetus_raw.pcm"
    prefiltered_wav = out_dir / f"{args.variant}_iapetus_pre.wav"
    rvc_wav = out_dir / f"{args.variant}_hmk_v3_raw.wav"
    mastered_wav = out_dir / f"{args.variant}_hmk_v3_master.wav"

    # 1) Google Gemini TTS (Iapetus)
    synthesize_gemini_tts(args.text, raw_pcm, api_key=api_key, voice_name=LOCKED_VOICE_NAME)

    # 2) Anti-noise pre-filter before RVC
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
            "highpass=f=75,lowpass=f=11000",
            "-ar",
            "24000",
            "-ac",
            "1",
            str(prefiltered_wav),
        ]
    )

    # 3) RVC HMK_v3 voice conversion (fail loudly — no raw fallback!)
    rvc_repo = Path(args.rvc_repo)
    rvc_python = Path(args.rvc_venv) / "bin" / "python"
    if not rvc_python.exists():
        raise FileNotFoundError(f"RVC Python venv not found: {rvc_python}")
    pth_path, index_path = locate_model_files(Path(args.model_dir), args.model_name)
    print(f"Using RVC model: {pth_path} | index: {index_path}", flush=True)

    run_rvc_inference(
        input_wav=prefiltered_wav,
        output_wav=rvc_wav,
        rvc_repo=rvc_repo,
        rvc_python=rvc_python,
        pth_path=pth_path,
        index_path=index_path,
        f0_method=args.f0_method,
        index_rate=args.index_rate,
        filter_radius=args.filter_radius,
        protect=args.protect,
        f0_up_key=args.f0_up_key,
    )

    # 4) Trim silence + gentle slot fit + V3.2 Studio Mic mastering
    trim_and_master(rvc_wav, mastered_wav)

    # 5) Optional mux into Act 6 of the 30s MP4
    if args.video_in and args.video_out:
        mux_into_act6(Path(args.video_in), mastered_wav, Path(args.video_out), start_ms=args.start_ms)


if __name__ == "__main__":
    main()
