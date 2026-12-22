#!/usr/bin/env python3
"""
Upgraded V2 30-second Horror-Action Score & Prominent Heartbeat SFX Generator
for unified-five-act-film (1080x1920, 30fps, 900 frames, 48kHz stereo).

Key upgrades requested by user:
  - Much stronger, deeper, unmistakable chest-thumping heartbeat (Acts 1-4)
  - Richer, darker, cinematic horror-action score (detuned bowed cello/bass swells,
    metallic industrial pulse, wider stereo atmosphere)
  - Exact frame-synced wall slams, mechanical clock ticks, panic climax, vacuum drop,
    golden-white shockwave braam, and clean Act 6 transition chimes.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000
DUR = 30.0
N = int(SR * DUR)
FPS = 30.0


def lowpass(x: np.ndarray, cutoff: float, order: int = 4) -> np.ndarray:
    sos = butter(order, min(cutoff, SR * 0.48), btype="low", fs=SR, output="sos")
    return sosfilt(sos, x)


def highpass(x: np.ndarray, cutoff: float, order: int = 3) -> np.ndarray:
    sos = butter(order, max(12.0, cutoff), btype="high", fs=SR, output="sos")
    return sosfilt(sos, x)


def bandpass(x: np.ndarray, low: float, high: float, order: int = 3) -> np.ndarray:
    sos = butter(order, [max(12.0, low), min(high, SR * 0.48)], btype="band", fs=SR, output="sos")
    return sosfilt(sos, x)


def add_stereo(
    mix_l: np.ndarray,
    mix_r: np.ndarray,
    start_s: float,
    sig_l: np.ndarray,
    sig_r: np.ndarray | None = None,
    gain: float = 1.0,
) -> None:
    if sig_r is None:
        sig_r = sig_l
    i0 = max(0, int(start_s * SR))
    if i0 >= N:
        return
    length = min(len(sig_l), len(sig_r), N - i0)
    if length <= 0:
        return
    mix_l[i0 : i0 + length] += sig_l[:length] * gain
    mix_r[i0 : i0 + length] += sig_r[:length] * gain


def synth_heartbeat_heavy(amp: float, pitch_scale: float = 1.0, tightness: float = 1.0) -> np.ndarray:
    """Deep, visceral, cinematic lub-dub heartbeat you feel in your chest."""
    dur = 0.48
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Lub (heavy sub-punch + low organic thump)
    f_lub = (118.0 * pitch_scale) * np.exp(-t * 16.0 * tightness) + 32.0
    env_lub = np.minimum(1.0, t / 0.006) * np.exp(-t * 10.8 * tightness)
    lub = np.sin(2 * np.pi * np.cumsum(f_lub) / SR) * env_lub
    # Dub (tighter higher response)
    gap = 0.145 / max(0.85, tightness)
    t2 = np.maximum(0.0, t - gap)
    f_dub = (145.0 * pitch_scale) * np.exp(-t2 * 20.0 * tightness) + 40.0
    env_dub = (t >= gap).astype(float) * np.minimum(1.0, t2 / 0.005) * np.exp(-t2 * 15.0 * tightness) * 0.78
    dub = np.sin(2 * np.pi * np.cumsum(f_dub) / SR) * env_dub
    # Slight harmonic warmth so it cuts through phone speakers!
    raw = lub + dub
    warm = np.tanh(raw * 2.2) * 0.85 + lowpass(np.tanh(raw * 3.8), 260) * 0.35
    return warm * amp


def synth_bowed_bass(t: np.ndarray, freqs_l: list[float], freqs_r: list[float], cutoff: float = 420.0) -> tuple[np.ndarray, np.ndarray]:
    """Rich dark bowed-cello/brass harmonic drone."""
    bl = np.zeros_like(t)
    br = np.zeros_like(t)
    for idx, (fl, fr) in enumerate(zip(freqs_l, freqs_r)):
        w = 0.42 / (idx * 0.45 + 1.0)
        # Saw-like soft-clipped bowed tone
        sl = np.sin(2 * np.pi * fl * t) + 0.45 * np.sin(4 * np.pi * fl * t) + 0.22 * np.sin(6 * np.pi * fl * t)
        sr = np.sin(2 * np.pi * fr * t) + 0.45 * np.sin(4 * np.pi * fr * t) + 0.22 * np.sin(6 * np.pi * fr * t)
        bl += np.tanh(sl * 1.65) * w
        br += np.tanh(sr * 1.65) * w
    return lowpass(bl, cutoff), lowpass(br, cutoff)


def synth_wall_slam(rng: np.random.Generator, pitch_hz: float = 64.0, pan: float = 0.0) -> tuple[np.ndarray, np.ndarray]:
    dur = 0.92
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    f_sub = pitch_hz * 2.1 * np.exp(-t * 10.5) + 27.0
    sub = np.sin(2 * np.pi * np.cumsum(f_sub) / SR) * np.exp(-t * 5.2) * np.minimum(1.0, t / 0.003)
    clang = (
        np.sin(2 * np.pi * 172 * t) * 0.42
        + np.sin(2 * np.pi * 265 * t) * 0.34
        + np.sin(2 * np.pi * 418 * t) * 0.24
        + np.sin(2 * np.pi * 705 * t) * 0.18
    ) * np.exp(-t * 8.8)
    noise = rng.normal(0, 1, len(t))
    crunch = bandpass(noise, 380, 5200) * np.exp(-t * 16.5) * 0.58
    glass_tail = bandpass(noise, 2400, 8600) * np.exp(-t * 6.8) * 0.16
    raw = np.tanh((sub * 1.45 + clang * 0.46 + crunch + glass_tail) * 1.65) * 0.84
    l_gain = np.sqrt(0.5 * (1.0 - np.clip(pan, -0.85, 0.85)))
    r_gain = np.sqrt(0.5 * (1.0 + np.clip(pan, -0.85, 0.85)))
    return raw * l_gain * 1.35, raw * r_gain * 1.35


def synth_clock_tick(rng: np.random.Generator, accent: bool = False) -> np.ndarray:
    dur = 0.06
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = 2200.0 if accent else 1680.0
    body = np.sin(2 * np.pi * freq * t) * np.exp(-t * 115.0)
    click = bandpass(rng.normal(0, 1, len(t)), 1400, 6200) * np.exp(-t * 165.0) * 0.78
    return (body * 0.58 + click) * (0.36 if accent else 0.23)


def synth_action_hit(rng: np.random.Generator, strength: float = 1.0) -> np.ndarray:
    dur = 0.30
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    f = 148.0 * np.exp(-t * 20.0) + 42.0
    kick = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 12.5)
    snare = bandpass(rng.normal(0, 1, len(t)), 500, 5600) * np.exp(-t * 20.0) * 0.55
    return np.tanh((kick * 1.3 + snare) * 1.55) * 0.46 * strength


def synth_shockwave_braam(rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
    dur = 4.9
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    f_sub = 120.0 * np.exp(-t * 3.5) + 32.0
    sub = np.sin(2 * np.pi * np.cumsum(f_sub) / SR) * np.minimum(1.0, t / 0.008) * np.exp(-t * 0.90)
    brass_l, brass_r = synth_bowed_bass(
        t,
        [73.42, 110.0, 146.83, 185.0, 220.0],
        [73.78, 110.42, 147.22, 185.55, 220.65],
        cutoff=1400.0,
    )
    brass_env = np.minimum(1.0, t / 0.032) * np.exp(-t * 0.68)
    noise_l = rng.normal(0, 1, len(t))
    noise_r = rng.normal(0, 1, len(t))
    shimmer_l = bandpass(noise_l, 1800, 9500) * np.minimum(1.0, t / 0.08) * np.exp(-t * 1.1) * 0.21
    shimmer_r = bandpass(noise_r, 1800, 9500) * np.minimum(1.0, t / 0.08) * np.exp(-t * 1.1) * 0.21
    out_l = np.tanh((sub * 0.95 + brass_l * brass_env * 0.78 + shimmer_l) * 1.35) * 0.88
    out_r = np.tanh((sub * 0.95 + brass_r * brass_env * 0.78 + shimmer_r) * 1.35) * 0.88
    return out_l, out_r


def synth_slide_whoosh_chime(rng: np.random.Generator, freq: float = 440.0) -> tuple[np.ndarray, np.ndarray]:
    dur = 0.65
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.sin(np.pi * np.clip(t / 0.42, 0.0, 1.0)) ** 1.8
    whoosh_l = bandpass(rng.normal(0, 1, len(t)), 280, 2200) * env * 0.085
    whoosh_r = bandpass(rng.normal(0, 1, len(t)), 320, 2400) * env * 0.085
    chime_env = np.minimum(1.0, t / 0.015) * np.exp(-t * 5.2)
    chime = (np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(2 * np.pi * freq * 1.5 * t)) * chime_env * 0.05
    return whoosh_l + chime, whoosh_r + chime


def build_score_and_sfx(out_wav: Path, seed: int = 2027) -> None:
    rng = np.random.default_rng(seed)
    t = np.linspace(0, DUR, N, endpoint=False)

    mix_l = np.zeros(N, dtype=np.float64)
    mix_r = np.zeros(N, dtype=np.float64)

    # 1. RICH DARK HORROR-ACTION BOWED SCORE (Acts 1-4)
    bow_l, bow_r = synth_bowed_bass(
        t,
        [55.0, 82.41, 110.0, 155.56],     # A1 + E2 + A2 + tritone D#3
        [55.32, 82.78, 110.48, 156.25],
        cutoff=560.0,
    )
    score_env = np.zeros(N)
    m1 = t < 3.0
    score_env[m1] = np.minimum(1.0, t[m1] / 0.5) * 0.30 * (0.74 + 0.26 * np.sin(t[m1] * 2.1))
    m2 = (t >= 3.0) & (t < 6.5)
    score_env[m2] = 0.30 + 0.22 * ((t[m2] - 3.0) / 3.5)
    m3 = (t >= 6.5) & (t < 10.0)
    score_env[m3] = 0.52 + 0.24 * ((t[m3] - 6.5) / 3.5)
    m4 = (t >= 10.0) & (t < 11.83)
    score_env[m4] = 0.76 + 0.16 * ((t[m4] - 10.0) / 1.83)
    m_cut = (t >= 11.77) & (t < 11.85)
    score_env[m_cut] *= np.linspace(1.0, 0.0, int(np.sum(m_cut)))

    mix_l += bow_l * score_env
    mix_r += bow_r * score_env

    # Rising dissonant screech / trailer tension (6.0s -> 11.83s)
    tritone_env = np.zeros(N)
    m_t = (t >= 3.5) & (t < 11.83)
    pt = np.clip((t[m_t] - 3.5) / (11.83 - 3.5), 0.0, 1.0)
    tritone_env[m_t] = (pt ** 1.4) * 0.26
    f_bend = 155.56 + 24.0 * np.clip((t - 6.5) / 5.3, 0.0, 1.0)
    screech_l = bandpass(np.sin(2 * np.pi * np.cumsum(f_bend) / SR) * 0.55 + np.sin(2 * np.pi * 233.08 * t) * 0.35, 160, 2100) * tritone_env
    screech_r = bandpass(np.sin(2 * np.pi * np.cumsum(f_bend * 1.007) / SR) * 0.55 + np.sin(2 * np.pi * 234.6 * t) * 0.35, 160, 2100) * tritone_env
    mix_l += screech_l
    mix_r += screech_r

    # Act 4 screaming riser (9.9s -> 11.83s)
    riser_env = np.zeros(N)
    mr = (t >= 9.9) & (t < 11.83)
    pr = np.clip((t[mr] - 9.9) / (11.83 - 9.9), 0.0, 1.0)
    riser_env[mr] = (pr ** 1.65) * 0.44
    f_rise = 138.0 * (2.0 ** (np.clip((t - 9.9) / 1.93, 0.0, 1.0) * 3.1))
    mix_l += np.tanh(np.sin(2 * np.pi * np.cumsum(f_rise) / SR) * 2.0) * riser_env * 0.52
    mix_r += np.tanh(np.sin(2 * np.pi * np.cumsum(f_rise * 1.012) / SR) * 2.0) * riser_env * 0.52

    # Dark cavernous wind atmosphere
    wind_env = score_env * 0.16
    mix_l += bandpass(rng.normal(0, 1, N), 160, 700) * wind_env
    mix_r += bandpass(rng.normal(0, 1, N), 180, 760) * wind_env

    # Vacuum stillness ring (11.83s -> 12.50s)
    m_still = (t >= 11.83) & (t < 12.50)
    ghost = np.sin(2 * np.pi * 1950.0 * t[m_still]) * 0.010
    mix_l[m_still] += ghost
    mix_r[m_still] += ghost

    # 2. PROMINENT CHEST-THUMPING HEARTBEAT (Acts 1 -> 4!)
    # Slow, menacing pulse in Act 1 (0.45s, 1.65s, 2.75s)
    for ts in [0.45, 1.65, 2.75]:
        add_stereo(mix_l, mix_r, ts, synth_heartbeat_heavy(amp=0.62, pitch_scale=0.92, tightness=0.92))
    # Exact 8 escalating choking spikes in Act 2
    hb_beats = [0.16, 0.34, 0.49, 0.61, 0.72, 0.81, 0.89, 0.95]
    hb_start_s = 98.0 / FPS
    hb_dur_s = 86.0 / FPS
    for idx, u in enumerate(hb_beats):
        ts = hb_start_s + u * hb_dur_s
        add_stereo(
            mix_l,
            mix_r,
            ts,
            synth_heartbeat_heavy(amp=0.72 + idx * 0.055, pitch_scale=0.96 + idx * 0.025, tightness=1.0 + idx * 0.045),
        )
    # Tight pounding heart under Act 3 walls (6.50s - 9.80s)
    for idx, ts in enumerate([6.65, 7.18, 7.68, 8.14, 8.56, 8.95, 9.32, 9.65]):
        add_stereo(mix_l, mix_r, ts, synth_heartbeat_heavy(amp=0.84, pitch_scale=1.06 + idx * 0.015, tightness=1.22))

    # 3. ACT 3: 4 MASSIVE GLASS/STEEL WALL SLAMS + CLOCK TICKS
    for ts, pitch_hz, pan in [
        (195 / FPS, 60.0, 0.00),
        (203 / FPS, 68.0, 0.55),
        (211 / FPS, 55.0, 0.00),
        (219 / FPS, 72.0, -0.55),
    ]:
        sl, sr_sig = synth_wall_slam(rng, pitch_hz=pitch_hz, pan=pan)
        add_stereo(mix_l, mix_r, ts, sl, sr_sig)

    for k, fr in enumerate(range(195, 300, 5)):
        tick = synth_clock_tick(rng, accent=(k % 3 == 0))
        pan_shift = 0.25 if k % 2 == 0 else -0.25
        add_stereo(mix_l, mix_r, fr / FPS, tick * (1 - pan_shift), tick * (1 + pan_shift))

    # 4. ACT 4: 31-DOORWAY PANIC CLIMAX
    hit_times = [10.00, 10.30, 10.56, 10.80, 11.00, 11.18, 11.34, 11.48, 11.60, 11.71]
    for i, ts in enumerate(hit_times):
        add_stereo(mix_l, mix_r, ts, synth_action_hit(rng, strength=0.72 + (i / len(hit_times)) * 0.65))

    # 5. ACT 5: GOLDEN-WHITE SHOCKWAVE DROP (12.50s)
    sw_l, sw_r = synth_shockwave_braam(rng)
    add_stereo(mix_l, mix_r, 375.0 / FPS, sw_l, sw_r)

    # 6. WARM SANCTUARY PAD (Act 5 -> softly under Act 6)
    pad_l, pad_r = synth_bowed_bass(
        t,
        [73.42, 110.0, 146.83, 185.0],
        [73.68, 110.35, 147.18, 185.42],
        cutoff=680.0,
    )
    pad_env = np.zeros(N)
    m5 = (t >= 12.5) & (t < 18.0)
    pad_env[m5] = np.minimum(1.0, (t[m5] - 12.5) / 1.1) * 0.36
    m6_trans = (t >= 17.6) & (t < 18.2)
    pad_env[t >= 18.0] = 0.11
    if np.any(m6_trans):
        pad_env[m6_trans] = np.linspace(0.36, 0.11, int(np.sum(m6_trans)))
    m_end = t >= 28.4
    pad_env[m_end] *= 0.5 * (1.0 + np.cos(np.pi * np.clip((t[m_end] - 28.4) / 1.55, 0.0, 1.0)))
    mix_l += pad_l * pad_env
    mix_r += pad_r * pad_env

    for fr, freq in [(540, 293.66), (650, 329.63), (760, 369.99), (860, 440.0)]:
        wl, wr = synth_slide_whoosh_chime(rng, freq=freq)
        add_stereo(mix_l, mix_r, fr / FPS, wl, wr)

    peak = max(1e-6, float(max(np.max(np.abs(mix_l)), np.max(np.abs(mix_r)))))
    mix_l = np.tanh(mix_l / peak * 1.2) * 0.90
    mix_r = np.tanh(mix_r / peak * 1.2) * 0.90

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    wavfile.write(str(out_wav), SR, np.clip(np.stack([mix_l, mix_r], axis=1) * 32767.0, -32768, 32767).astype(np.int16))
    print(f"Generated V2 horror-action score + heavy heartbeat SFX: {out_wav} ({DUR:.2f}s, {SR}Hz stereo)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate 30s V2 eerie action score & heavy heartbeat SFX WAV")
    parser.add_argument("--out", default="out/score_sfx_30s.wav")
    args = parser.parse_args()
    build_score_and_sfx(Path(args.out))


if __name__ == "__main__":
    main()
