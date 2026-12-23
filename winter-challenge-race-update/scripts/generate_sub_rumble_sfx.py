#!/usr/bin/env python3
"""Generate a restrained 38-54 Hz damped sub-rumble pulse for HIT accents."""
from __future__ import annotations

import math
import struct
import wave
from pathlib import Path

SAMPLE_RATE = 48000
DURATION_SEC = 1.6
OUT_PATH = Path("public/audio/sub_rumble.wav")


def main() -> None:
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    num_samples = int(SAMPLE_RATE * DURATION_SEC)
    with wave.open(str(OUT_PATH), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for i in range(num_samples):
            t = i / SAMPLE_RATE
            attack = min(1.0, t / 0.025)
            decay = math.exp(-3.4 * t)
            fade_out = max(0.0, min(1.0, (DURATION_SEC - t) / 0.08))
            env = attack * decay * fade_out
            freq = 54.0 - 16.0 * (t / DURATION_SEC)
            sig = 0.72 * math.sin(2.0 * math.pi * freq * t) + 0.28 * math.sin(
                2.0 * math.pi * (freq * 0.5) * t
            )
            sample = max(-1.0, min(1.0, sig * env * 0.42))
            frames += struct.pack("<h", int(sample * 32767))
        wf.writeframes(bytes(frames))
    print(f"Generated {OUT_PATH} ({DURATION_SEC:.1f}s @ {SAMPLE_RATE}Hz mono)")


if __name__ == "__main__":
    main()
