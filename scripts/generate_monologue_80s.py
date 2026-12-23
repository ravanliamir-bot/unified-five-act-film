#!/usr/bin/env python3
"""Generate a single continuous 78-80s dry studio English narration in ONE Gemini TTS call.

Why 1 call:
- gemini-2.5-flash-preview-tts free tier has a strict 10 requests/day quota.
- Synthesizing the entire 4-state monologue in 1 call preserves natural vocal continuity
  of a single male speaker AND uses only 1 quota unit per run.

Features:
- ONE male speaker (default: Charon; optional: Fenrir) — NO RVC, NO Fish Audio.
- Zero background music, dry close-mic studio presence (-13 LUFS target).
- Preserves literal [SILENCE] dead air pauses cleanly without aggressive tail clipping.
- Outputs:
    out/monologue_80s.wav
    out/monologue_80s.mp3
    out/qa_monologue_80s.txt
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

MODEL = "gemini-2.5-flash-preview-tts"
SAMPLE_RATE_TTS = 24000
SAMPLE_RATE_OUT = 48000

MASTERING_FILTER = (
    "highpass=f=75,"
    "equalizer=f=180:width_type=o:width=1.2:g=2.5,"
    "equalizer=f=420:width_type=o:width=1.2:g=-1.5,"
    "equalizer=f=3200:width_type=o:width=1.2:g=2.2,"
    "lowpass=f=14500,"
    "acompressor=threshold=-18dB:ratio=3:attack=8:release=80:makeup=3,"
    "loudnorm=I=-13:TP=-1.2:LRA=9"
)

FULL_PROMPT = """VOICE DIRECTION:
Generate a single continuous 78–80 second English narration with crisp close-mic studio presence, dry room, zero background music.
Use ONE male speaker performing sharp psychological whiplash between four vocal states:
- STATE A (HITS): cold, razor-sharp, mocking whisper-snarl, slightly faster pace, tight breath, invasive proximity, subtle contempt, NO yelling.
- STATE B (SOCRATIC QUESTIONS): instant drop after dead silence; warm, grounded, genuinely curious, slow, human, soft chest voice, zero threat.
- STATE C (RAW MONOLOGUE): unpolished, slightly uneven, candid, tired-honest, natural breathing room.
- STATE D (UNRESOLVED CLOSE): barely above a breath, trailing off unfinished.

CRITICAL: Preserve every [SILENCE] cue as literal dead air pause. NEVER read brackets, timestamps, labels, or stage directions aloud. Speak ONLY the narration text.

[STATE A: cold, mocking whisper]
"Not ready yet." Oh, adorable. You're still protecting that sacred museum piece in your head where nobody can laugh at it.

[STATE A: tighter, cutting, slightly faster]
As long as it rots on localhost, you're still a genius in theory. The second you ship, you become measurable. You become painfully ordinary.

[1.0s dead silence]

[STATE B: warm, calm, curious, slow]
Wait. If you actually let something ordinary leave your hands today... what's the exact worst thing that happens to who you are?

[STATE A: instant snap back, cruel intimacy]
You don't even hate failing. You're terrified of being caught trying with no armor on.

[STATE A: accelerating, piercing sarcasm]
Every "one more tweak" is just a desperate bribe so strangers won't confirm the ugliest thought you already have about yourself.

[STATE A: colder, sharp finality]
Go ahead, blame the tool, delete the draft, pretend you never even cared. You're not protecting your standards. You're hiding your shaking hands.

[1.2s dead silence]

[STATE B: soft, steady, grounded human voice]
Hold on. Who are you actually trying to protect right now—the work... or the version of you that can't bear to look unfinished?

[STATE C: raw, unpolished, real inner monologue]
Look at this mess from my own week. Thirty-three seconds of audio slammed into a thirty-second video. It bled straight over my own cards. Chopped the last line right off. My first instinct? Kill the file. Wipe the trace. Say I'll redo it when I'm in the mood. Maybe I will redo it. Maybe I won't. I don't even know if leaving this cut up is brave or just embarrassing.

[1.0s dead silence]

[STATE D: barely above a breath, trailing off unfinished]
Funny how hard it is to tell the difference... between waiting until it's good... and waiting until nobody's watching.
"""


def run(cmd: list[str], check: bool = True) -> subprocess.CompletedProcess[str]:
    res = subprocess.run(cmd, text=True, capture_output=True)
    if check and res.returncode != 0:
        raise RuntimeError(
            f"Command failed ({res.returncode}): {' '.join(cmd)}\nSTDERR:\n{res.stderr}"
        )
    return res


def probe_duration(path: Path) -> float:
    res = run([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(path),
    ])
    return float(res.stdout.strip())


def extract_pcm_b64(payload: dict) -> str:
    candidates = payload.get("candidates") or []
    if not candidates:
        raise RuntimeError(f"Gemini TTS returned no candidates: {json.dumps(payload)[:800]}")
    for part in candidates[0].get("content", {}).get("parts", []):
        inline = part.get("inlineData") or part.get("inline_data") or {}
        data = inline.get("data")
        if data:
            return data
    raise RuntimeError(f"No audio inlineData found in response: {json.dumps(payload)[:800]}")


def synthesize_full(api_key: str, voice: str, out_wav: Path) -> None:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent?key={api_key}"
    body = json.dumps({
        "contents": [{"parts": [{"text": FULL_PROMPT}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": voice,
                    }
                }
            },
        },
    }).encode("utf-8")

    last_err: Exception | None = None
    for attempt in range(1, 5):
        req = urllib.request.Request(
            url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=240) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
            pcm_bytes = base64.b64decode(extract_pcm_b64(payload))
            with wave.open(str(out_wav), "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(SAMPLE_RATE_TTS)
                wf.writeframes(pcm_bytes)
            return
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", errors="replace")[:700]
            last_err = RuntimeError(f"HTTP {e.code}: {detail}")
            if e.code in (500, 502, 503, 504) and attempt < 4:
                wait = 5 * attempt
                print(f"  [retry {attempt}/3] HTTP {e.code}, waiting {wait}s...", flush=True)
                time.sleep(wait)
                continue
            raise last_err from e
        except Exception as e:
            last_err = e
            if attempt < 4:
                wait = 5 * attempt
                print(f"  [retry {attempt}/3] {e}, waiting {wait}s...", flush=True)
                time.sleep(wait)
                continue
            raise last_err from e


def parse_ebur128(wav_path: Path) -> dict[str, str]:
    res = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(wav_path), "-af", "ebur128=peak=true", "-f", "null", "-"], check=False)
    out = res.stderr
    metrics: dict[str, str] = {}
    m_i = re.search(r"I:\s*([-\d.]+)\s*LUFS", out)
    m_lra = re.search(r"LRA:\s*([-\d.]+)\s*LU", out)
    m_tp = re.search(r"Peak:\s*([-\d.]+)\s*dBFS", out)
    if m_i:
        metrics["I_LUFS"] = m_i.group(1)
    if m_lra:
        metrics["LRA_LU"] = m_lra.group(1)
    if m_tp:
        metrics["TP_dBFS"] = m_tp.group(1)
    return metrics


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--voice", default="Charon", help="Gemini TTS voice name (Charon or Fenrir)")
    parser.add_argument("--out-dir", default="out", help="Output directory")
    args = parser.parse_args()

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("::error::GEMINI_API_KEY environment variable is missing.", file=sys.stderr)
        sys.exit(1)

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        raw_wav = tmp_dir / "raw_24k.wav"
        print(f"[TTS] Generating continuous 80s monologue in 1 single API call (voice={args.voice})...", flush=True)
        synthesize_full(api_key, args.voice, raw_wav)
        raw_dur = probe_duration(raw_wav)

        out_wav = out_dir / "monologue_80s.wav"
        out_mp3 = out_dir / "monologue_80s.mp3"
        out_qa = out_dir / "qa_monologue_80s.txt"

        print(f"[MASTER] Raw duration={raw_dur:.2f}s. Applying dry close-mic mastering (-13 LUFS) + 2.0s dead black tail...", flush=True)
        run([
            "ffmpeg", "-y", "-i", str(raw_wav),
            "-af", f"{MASTERING_FILTER},apad=pad_dur=2.0",
            "-ar", str(SAMPLE_RATE_OUT), "-ac", "1", "-c:a", "pcm_s16le",
            str(out_wav),
        ])
        run([
            "ffmpeg", "-y", "-i", str(out_wav),
            "-c:a", "libmp3lame", "-b:a", "192k", "-ar", str(SAMPLE_RATE_OUT), "-ac", "1",
            str(out_mp3),
        ])

        final_dur = probe_duration(out_wav)
        loud = parse_ebur128(out_wav)
        qa_text = "\n".join([
            f"Voice: {args.voice}",
            f"Model: {MODEL} (1 single request)",
            f"Raw duration: {raw_dur:.2f}s",
            f"Final duration (+2.0s dead black tail): {final_dur:.2f}s",
            f"LOUDNESS: I={loud.get('I_LUFS', 'n/a')} LUFS | LRA={loud.get('LRA_LU', 'n/a')} LU | TP={loud.get('TP_dBFS', 'n/a')} dBFS",
        ]) + "\n"
        out_qa.write_text(qa_text, encoding="utf-8")
        print(qa_text, flush=True)


if __name__ == "__main__":
    main()
