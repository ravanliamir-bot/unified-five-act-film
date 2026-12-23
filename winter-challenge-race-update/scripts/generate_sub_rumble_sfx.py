#!/usr/bin/env python3
"""Synthesize a subtle low-frequency sub-rumble SFX for State A Hit scenes."""

from __future__ import annotations

import math
import random
import struct
import wave
from pathlib import Path

SR = 48000
DURATION_SEC = 8.0
TARGET_PEAK = 0.25


def main() -> None:
    out_path = Path(__file__).resolve().parent.parent / "public" / "sfx" / "sub_rumble_hit.wav"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    n = int(SR * DURATION_SEC)
    fade_in = int(SR * 0.08)
    fade_out = int(SR * 0.12)
    rng = random.Random(42)
    lp_state = 0.0
    samples: list[float] = []
    for i in range(n):
        t = i / SR
        pulse = 0.72 + 0.28 * math.sin(2.0 * math.pi * 0.35 * t)
        sub1 = math.sin(2.0 * math.pi * 42.0 * t) * 0.62
        sub2 = math.sin(2.0 * math.pi * 63.0 * t + 0.4) * 0.24
        white = rng.uniform(-1.0, 1.0)
        lp_state = lp_state * 0.992 + white * 0.008
        air = lp_state * 0.85
        env = 1.0
        if i < fade_in:
            env = i / float(fade_in)
        elif i >= n - fade_out:
            env = (n - 1 - i) / float(fade_out)
        samples.append((sub1 + sub2 + air) * pulse * env)
    max_abs = max(abs(s) for s in samples) or 1.0
    scale = TARGET_PEAK / max_abs
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        raw = bytearray()
        for s in samples:
            val = max(-32767, min(32767, int(round(s * scale * 32767))))
            raw.extend(struct.pack("<h", val))
        wf.writeframes(raw)
    print(f"Wrote {out_path} ({DURATION_SEC:.1f}s, {SR}Hz, peak={TARGET_PEAK:.2f} / -12 dBFS)")


if __name__ == "__main__":
    main()
