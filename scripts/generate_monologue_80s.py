#!/usr/bin/env python3
"""Generate a continuous 78-80s dry studio English narration using Gemini TTS.

Features:
- ONE male speaker (default: Charon; optional: Fenrir) — NO RVC, NO Fish Audio.
- Zero background music, dry close-mic studio presence (-13 LUFS target).
- 4 distinct vocal states (STATE A, B, C, D) synthesized per segment so every
  psychological whiplash transition hits accurately without drift.
- Literal 0 dB digital dead-air [SILENCE] gaps enforced both before and AFTER
  EQ/compression/loudnorm mastering so no room tone or compressor tail leaks in.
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
import struct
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

# Exact timeline (sum = 80.00s):
# Each entry is either ("speech", id, state, target_sec, style_prompt, text)
# or ("silence", id, label, duration_sec)
TIMELINE = [
    (
        "speech",
        "seg01_stateA",
        "STATE A: cold, mocking whisper",
        7.0,
        (
            "Deliver as a single male speaker with crisp close-mic studio presence, dry room, zero music. "
            "STATE A: cold, razor-sharp, mocking whisper-snarl, tight breath, invasive proximity, subtle contempt, NO yelling. "
            "Steady brisk pace so the entire line finishes cleanly within 6.5 seconds. "
            "DO NOT read any instructions, brackets, or labels aloud. Speak ONLY the exact text after SCRIPT:"
        ),
        '"Not ready yet." Oh, adorable. You\'re still protecting that sacred museum piece in your head where nobody can laugh at it.',
    ),
    (
        "speech",
        "seg02_stateA",
        "STATE A: tighter, cutting, slightly faster",
        8.0,
        (
            "Deliver as the same male speaker, crisp close-mic studio presence, dry room, zero music. "
            "STATE A escalated: tighter, more cutting, slightly faster cold whisper-snarl with quiet contempt. "
            "Hit 'localhost', 'measurable', and 'painfully ordinary' sharply. Finish within 7.5 seconds. "
            "DO NOT read any instructions or labels aloud. Speak ONLY the exact text after SCRIPT:"
        ),
        "As long as it rots on localhost, you're still a genius in theory. The second you ship, you become measurable. You become painfully ordinary.",
    ),
    ("silence", "sil01", "SILENCE: literal dead air (00:15-00:16)", 1.0),
    (
        "speech",
        "seg03_stateB",
        "STATE B: warm, calm, curious, slow",
        6.0,
        (
            "Deliver as the same male speaker, crisp close-mic studio presence, dry room, zero music. "
            "STATE B: complete vocal shift. Drop ALL coldness, whisper, and contempt instantly. "
            "Speak in a warm, grounded, genuinely curious, slow, human soft chest voice with zero threat. "
            "Finish cleanly within 5.8 seconds. "
            "DO NOT read any instructions or labels aloud. Speak ONLY the exact text after SCRIPT:"
        ),
        "Wait. If you actually let something ordinary leave your hands today... what's the exact worst thing that happens to who you are?",
    ),
    (
        "speech",
        "seg04_stateA",
        "STATE A: instant snap back, cruel intimacy",
        7.0,
        (
            "Deliver as the same male speaker, crisp close-mic studio presence, dry room, zero music. "
            "STATE A snap back: instant return to cold, razor-sharp, mocking whisper-snarl with cruel intimacy, tight breath, NO yelling. "
            "Finish cleanly within 6.2 seconds. "
            "DO NOT read any instructions or labels aloud. Speak ONLY the exact text after SCRIPT:"
        ),
        "You don't even hate failing. You're terrified of being caught trying with no armor on.",
    ),
    (
        "speech",
        "seg05_stateA",
        "STATE A: accelerating, piercing sarcasm",
        7.0,
        (
            "Deliver as the same male speaker, crisp close-mic studio presence, dry room, zero music. "
            "STATE A: accelerating, piercing sarcasm, cold contempt, tight close-mic whisper-snarl, NO yelling. "
            "Bite down on 'one more tweak' and 'desperate bribe'. Finish cleanly within 6.6 seconds. "
            "DO NOT read any instructions or labels aloud. Speak ONLY the exact text after SCRIPT:"
        ),
        'Every "one more tweak" is just a desperate bribe so strangers won\'t confirm the ugliest thought you already have about yourself.',
    ),
    (
        "speech",
        "seg06_stateA",
        "STATE A: colder, sharp finality",
        7.0,
        (
            "Deliver as the same male speaker, crisp close-mic studio presence, dry room, zero music. "
            "STATE A: colder, flatter, sharp finality. Quiet contempt, close-mic dry whisper-edge, NO yelling. "
            "Land 'hiding your shaking hands' with cold precision. Finish cleanly within 6.6 seconds. "
            "DO NOT read any instructions or labels aloud. Speak ONLY the exact text after SCRIPT:"
        ),
        "Go ahead, blame the tool, delete the draft, pretend you never even cared. You're not protecting your standards. You're hiding your shaking hands.",
    ),
    ("silence", "sil02", "SILENCE: literal dead air (00:43-00:44.2)", 1.2),
    (
        "speech",
        "seg07_stateB",
        "STATE B: soft, steady, grounded human voice",
        5.8,
        (
            "Deliver as the same male speaker, crisp close-mic studio presence, dry room, zero music. "
            "STATE B: instant drop into a soft, steady, warm, grounded human chest voice. "
            "Genuinely curious, unhurried, zero threat, calm presence. Finish cleanly within 5.6 seconds. "
            "DO NOT read any instructions or labels aloud. Speak ONLY the exact text after SCRIPT:"
        ),
        "Hold on. Who are you actually trying to protect right now—the work... or the version of you that can't bear to look unfinished?",
    ),
    (
        "speech",
        "seg08_stateC",
        "STATE C: raw, unpolished, real inner monologue",
        19.0,
        (
            "Deliver as the same male speaker, crisp close-mic studio presence, dry room, zero music. "
            "STATE C: raw, unpolished, slightly uneven, candid, tired-honest inner monologue with natural breathing room. "
            "Zero announcer polish, zero performance theatrics—sound like a real person thinking out loud late at night. "
            "Keep a natural conversational pace so the full paragraph finishes around 17 to 18.5 seconds. "
            "DO NOT read any instructions or labels aloud. Speak ONLY the exact text after SCRIPT:"
        ),
        (
            "Look at this mess from my own week. Thirty-three seconds of audio slammed into a thirty-second video. "
            "It bled straight over my own cards. Chopped the last line right off. My first instinct? Kill the file. "
            "Wipe the trace. Say I'll redo it when I'm in the mood. Maybe I will redo it. Maybe I won't. "
            "I don't even know if leaving this cut up is brave or just embarrassing."
        ),
    ),
    ("silence", "sil03", "SILENCE: literal dead air (01:09-01:10)", 1.0),
    (
        "speech",
        "seg09_stateD",
        "STATE D: barely above a breath, trailing off unfinished",
        8.0,
        (
            "Deliver as the same male speaker, crisp close-mic studio presence, dry room, zero music. "
            "STATE D: barely above a breath, quiet, fragile, trailing off unfinished—like a quiet realization left hanging in the air. "
            "Slow, intimate, fading naturally at the end without cutting off any word. Finish within 7.5 seconds. "
            "DO NOT read any instructions or labels aloud. Speak ONLY the exact text after SCRIPT:"
        ),
        "Funny how hard it is to tell the difference... between waiting until it's good... and waiting until nobody's watching.",
    ),
    ("silence", "sil04", "SILENCE: hold dead black (01:18-01:20)", 2.0),
]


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


def synthesize_segment(api_key: str, voice: str, style_prompt: str, text: str, out_wav: Path) -> None:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent?key={api_key}"
    prompt = f"{style_prompt}\n\nSCRIPT:\n{text}"
    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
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
    for attempt in range(1, 6):
        req = urllib.request.Request(
            url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=180) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
            pcm_bytes = base64.b64decode(extract_pcm_b64(payload))
            with wave.open(str(out_wav), "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(SAMPLE_RATE_TTS)
                wf.writeframes(pcm_bytes)
            return
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", errors="replace")[:500]
            last_err = RuntimeError(f"HTTP {e.code}: {detail}")
            if e.code in (429, 500, 502, 503, 504) and attempt < 5:
                wait = 4 * attempt
                print(f"  [retry {attempt}/4] HTTP {e.code}, waiting {wait}s...", flush=True)
                time.sleep(wait)
                continue
            raise last_err from e
        except Exception as e:
            last_err = e
            if attempt < 5:
                wait = 4 * attempt
                print(f"  [retry {attempt}/4] {e}, waiting {wait}s...", flush=True)
                time.sleep(wait)
                continue
            raise last_err from e


def atempo_chain(factor: float) -> str:
    """Build chained ffmpeg atempo filters for any positive speed ratio."""
    parts = []
    f = factor
    while f > 2.0:
        parts.append("atempo=2.0")
        f /= 2.0
    while f < 0.5:
        parts.append("atempo=0.5")
        f /= 0.5
    parts.append(f"atempo={f:.5f}")
    return ",".join(parts)


def trim_and_fit(raw_wav: Path, fitted_wav: Path, target_sec: float, is_state_d: bool) -> tuple[float, float, float]:
    """Gently trim leading dead air, fit within target window, resample to 48kHz mono PCM16."""
    # Trim leading silence only (never aggressively clip quiet whispered tails).
    trimmed_wav = raw_wav.with_name(raw_wav.stem + "_trim.wav")
    lead_thresh = "-60dB" if is_state_d else "-55dB"
    run([
        "ffmpeg", "-y", "-i", str(raw_wav),
        "-af", f"silenceremove=start_periods=1:start_duration=0.02:start_threshold={lead_thresh}:start_silence=0.03",
        "-ar", str(SAMPLE_RATE_OUT), "-ac", "1", "-c:a", "pcm_s16le",
        str(trimmed_wav),
    ])

    raw_dur = probe_duration(trimmed_wav)
    # If speech is longer than target, speed up smoothly; cap mild speedup to preserve voice realism.
    max_speech = target_sec - 0.12
    speed = 1.0
    if raw_dur > max_speech and max_speech > 0.5:
        speed = min(raw_dur / max_speech, 1.45)

    filters = []
    if abs(speed - 1.0) > 0.02:
        filters.append(atempo_chain(speed))
    # Gentle edge safety pad to target_sec (never truncates words).
    if filters:
        run([
            "ffmpeg", "-y", "-i", str(trimmed_wav),
            "-af", ",".join(filters),
            "-ar", str(SAMPLE_RATE_OUT), "-ac", "1", "-c:a", "pcm_s16le",
            str(fitted_wav),
        ])
    else:
        run([
            "ffmpeg", "-y", "-i", str(trimmed_wav),
            "-ar", str(SAMPLE_RATE_OUT), "-ac", "1", "-c:a", "pcm_s16le",
            str(fitted_wav),
        ])

    fitted_dur = probe_duration(fitted_wav)
    return raw_dur, fitted_dur, speed


def read_pcm16(path: Path) -> bytearray:
    with wave.open(str(path), "rb") as wf:
        if wf.getnchannels() != 1 or wf.getsampwidth() != 2 or wf.getframerate() != SAMPLE_RATE_OUT:
            raise RuntimeError(f"Unexpected WAV format for {path}: ch={wf.getnchannels()} sw={wf.getsampwidth()} sr={wf.getframerate()}")
        return bytearray(wf.readframes(wf.getnframes()))


def write_pcm16(path: Path, pcm: bytes | bytearray) -> None:
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE_OUT)
        wf.writeframes(pcm)


def apply_edge_microfade(pcm: bytearray, fade_ms: float = 12.0) -> None:
    n_total = len(pcm) // 2
    n_fade = min(int(SAMPLE_RATE_OUT * fade_ms / 1000.0), n_total // 4)
    if n_fade <= 1:
        return
    for i in range(n_fade):
        gain = i / float(n_fade)
        # fade in
        s_in = struct.unpack_from("<h", pcm, i * 2)[0]
        struct.pack_into("<h", pcm, i * 2, int(round(s_in * gain)))
        # fade out
        j = n_total - 1 - i
        s_out = struct.unpack_from("<h", pcm, j * 2)[0]
        struct.pack_into("<h", pcm, j * 2, int(round(s_out * gain)))


def measure_peak_int16(pcm: bytearray | bytes, start_sample: int, end_sample: int) -> int:
    start_byte = max(0, start_sample) * 2
    end_byte = min(len(pcm) // 2, end_sample) * 2
    if end_byte <= start_byte:
        return 0
    max_abs = 0
    for (s,) in struct.iter_unpack("<h", pcm[start_byte:end_byte]):
        a = abs(s)
        if a > max_abs:
            max_abs = a
    return max_abs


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
    parser.add_argument("--voice", default="Charon", help="Gemini TTS voice name (e.g., Charon or Fenrir)")
    parser.add_argument("--out-dir", default="out", help="Output directory")
    args = parser.parse_args()

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("::error::GEMINI_API_KEY environment variable is missing.", file=sys.stderr)
        sys.exit(1)

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    qa_lines: list[str] = [
        f"Voice: {args.voice}",
        f"Model: {MODEL}",
        "Target: 78-80s, -13 LUFS, dry close-mic studio, zero music, literal 0 dB [SILENCE] gaps",
        "",
        "SEGMENT TIMELINE:",
    ]

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        assembled = bytearray()
        silence_ranges: list[tuple[str, int, int, float]] = []
        cursor_samples = 0

        for item in TIMELINE:
            if item[0] == "silence":
                _, seg_id, label, dur_sec = item
                n_samples = int(round(dur_sec * SAMPLE_RATE_OUT))
                assembled.extend(b"\x00\x00" * n_samples)
                start_s = cursor_samples
                end_s = cursor_samples + n_samples
                silence_ranges.append((seg_id, start_s, end_s, dur_sec))
                qa_lines.append(
                    f"  {start_s/SAMPLE_RATE_OUT:06.2f}s - {end_s/SAMPLE_RATE_OUT:06.2f}s | {seg_id} | {label} | dur={dur_sec:.2f}s"
                )
                cursor_samples = end_s
            else:
                _, seg_id, state_label, target_sec, style_prompt, text = item
                print(f"[TTS] Generating {seg_id} ({state_label}) with voice={args.voice}...", flush=True)
                raw_wav = tmp_dir / f"{seg_id}_raw.wav"
                fitted_wav = tmp_dir / f"{seg_id}_fit.wav"
                synthesize_segment(api_key, args.voice, style_prompt, text, raw_wav)
                raw_dur, fit_dur, speed = trim_and_fit(
                    raw_wav, fitted_wav, target_sec, is_state_d=(seg_id == "seg09_stateD")
                )
                pcm = read_pcm16(fitted_wav)
                apply_edge_microfade(pcm, fade_ms=12.0)

                # Pad slightly with zero samples if segment finished under target_sec so cue timestamps stay aligned.
                target_samples = int(round(target_sec * SAMPLE_RATE_OUT))
                actual_samples = len(pcm) // 2
                if actual_samples < target_samples:
                    pad_samples = target_samples - actual_samples
                    pcm.extend(b"\x00\x00" * pad_samples)
                start_s = cursor_samples
                end_s = cursor_samples + (len(pcm) // 2)
                assembled.extend(pcm)
                qa_lines.append(
                    f"  {start_s/SAMPLE_RATE_OUT:06.2f}s - {end_s/SAMPLE_RATE_OUT:06.2f}s | {seg_id} | {state_label} | raw={raw_dur:.2f}s fit={fit_dur:.2f}s speed={speed:.2f}x slot={len(pcm)/(2*SAMPLE_RATE_OUT):.2f}s"
                )
                cursor_samples = end_s

        pre_master = tmp_dir / "pre_master.wav"
        post_master_raw = tmp_dir / "post_master_raw.wav"
        write_pcm16(pre_master, assembled)

        print("[MASTER] Applying dry close-mic studio presence chain (-13 LUFS)...", flush=True)
        run([
            "ffmpeg", "-y", "-i", str(pre_master),
            "-af", MASTERING_FILTER,
            "-ar", str(SAMPLE_RATE_OUT), "-ac", "1", "-c:a", "pcm_s16le",
            str(post_master_raw),
        ])

        # RE-ZERO exact silence ranges after EQ/compression/loudnorm so dead air is LITERALLY 0 dB (zero floor noise).
        master_pcm = read_pcm16(post_master_raw)
        n_master_samples = len(master_pcm) // 2
        qa_lines.append("")
        qa_lines.append("LITERAL 0 dB SILENCE VERIFICATION (post-mastering re-zeroed):")
        for seg_id, start_s, end_s, dur_sec in silence_ranges:
            s_byte = max(0, start_s) * 2
            e_byte = min(n_master_samples, end_s) * 2
            if e_byte > s_byte:
                # Apply tiny 8ms micro-fade out right before silence & in right after to avoid clicks
                fade_n = int(SAMPLE_RATE_OUT * 0.008)
                for i in range(fade_n):
                    pos_pre = start_s - fade_n + i
                    if 0 <= pos_pre < n_master_samples:
                        g = 1.0 - (i / float(fade_n))
                        val = struct.unpack_from("<h", master_pcm, pos_pre * 2)[0]
                        struct.pack_into("<h", master_pcm, pos_pre * 2, int(round(val * g)))
                    pos_post = end_s + i
                    if 0 <= pos_post < n_master_samples:
                        g = i / float(fade_n)
                        val = struct.unpack_from("<h", master_pcm, pos_post * 2)[0]
                        struct.pack_into("<h", master_pcm, pos_post * 2, int(round(val * g)))
                master_pcm[s_byte:e_byte] = b"\x00" * (e_byte - s_byte)
            peak = measure_peak_int16(master_pcm, start_s, end_s)
            qa_lines.append(
                f"  {seg_id}: {start_s/SAMPLE_RATE_OUT:06.2f}s - {end_s/SAMPLE_RATE_OUT:06.2f}s ({dur_sec:.2f}s) | max_abs_sample={peak} (0 = literal digital silence)"
            )

        out_wav = out_dir / "monologue_80s.wav"
        out_mp3 = out_dir / "monologue_80s.mp3"
        out_qa = out_dir / "qa_monologue_80s.txt"

        write_pcm16(out_wav, master_pcm)
        run([
            "ffmpeg", "-y", "-i", str(out_wav),
            "-c:a", "libmp3lame", "-b:a", "192k", "-ar", str(SAMPLE_RATE_OUT), "-ac", "1",
            str(out_mp3),
        ])

        total_dur = probe_duration(out_wav)
        loud = parse_ebur128(out_wav)
        qa_lines.append("")
        qa_lines.append(f"FINAL TOTAL DURATION: {total_dur:.2f}s")
        qa_lines.append(
            f"LOUDNESS: I={loud.get('I_LUFS', 'n/a')} LUFS | LRA={loud.get('LRA_LU', 'n/a')} LU | TP={loud.get('TP_dBFS', 'n/a')} dBFS"
        )
        qa_text = "\n".join(qa_lines) + "\n"
        out_qa.write_text(qa_text, encoding="utf-8")
        print(qa_text, flush=True)


if __name__ == "__main__":
    main()
