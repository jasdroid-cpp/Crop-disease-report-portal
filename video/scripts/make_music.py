import json
import os
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100

with open(os.path.join(ROOT, "timing.json"), encoding="utf-8") as f:
    timing = json.load(f)
DUR = timing["total"]

rng = np.random.default_rng(7)
t = np.arange(int(DUR * SR)) / SR
L = np.zeros_like(t)
R = np.zeros_like(t)


def midi(n):
    return 440.0 * (2.0 ** ((n - 69) / 12.0))


def add(sig, pan=0.5, start=0.0):
    i0 = int(start * SR)
    i1 = min(len(t), i0 + len(sig))
    if i1 <= i0:
        return
    s = sig[: i1 - i0]
    L[i0:i1] += s * np.sqrt(1.0 - pan)
    R[i0:i1] += s * np.sqrt(pan)


# chord progression in C major, 4s per chord
CHORDS = [
    [48, 55, 60, 64, 67],  # C
    [45, 52, 57, 60, 64],  # Am
    [41, 48, 53, 57, 60],  # F
    [43, 50, 55, 59, 62],  # G
]
BAR = 4.0
PENTA = [72, 74, 76, 79, 81, 84, 79, 76]  # C D E G A C A G

# ---- warm pad + soft bass ----
n_bars = int(np.ceil(DUR / BAR)) + 1
for b in range(n_bars):
    chord = CHORDS[b % 4]
    start = b * BAR
    seg_len = min(BAR + 1.0, DUR - start)
    if seg_len <= 0:
        continue
    tt = np.arange(int(seg_len * SR)) / SR
    env = np.minimum(1.0, tt / 1.1) * np.minimum(1.0, (seg_len - tt) / 1.2)
    env = np.clip(env, 0, 1)
    # bass root
    f = midi(chord[0] - 12)
    bass = 0.16 * np.sin(2 * np.pi * f * tt) * env
    add(bass.astype(np.float32), 0.5, start)
    # pads
    for k, note in enumerate(chord[1:]):
        f = midi(note)
        vib = 1.0 + 0.0015 * np.sin(2 * np.pi * 0.25 * tt + k)
        phase = 2 * np.pi * f * np.cumsum(vib) / SR
        tone = (
            0.55 * np.sin(phase)
            + 0.22 * np.sin(2 * phase + 0.4)
            + 0.10 * np.sin(3 * phase + 0.9)
        )
        tone *= 0.075 * env
        pan = 0.3 + 0.12 * k
        add(tone.astype(np.float32), min(0.85, pan), start)

# ---- soft plucked melody (Indian-inspired pentatonic) ----
pattern = [0, None, 2, None, 3, 4, None, 2, None, 5, None, 4, 3, None, 2, 0]
step = 0.5  # seconds per eighth at 60 BPM feel (soft, slow)
n_steps = int(DUR / step)
for i in range(n_steps):
    idx = pattern[i % len(pattern)]
    if idx is None:
        continue
    # skip some phrases for air
    if (i // 16) % 4 == 2 and i % 16 in (0, 1, 2):
        continue
    note = PENTA[idx % len(PENTA)]
    f = midi(note)
    tt = np.arange(int(1.6 * SR)) / SR
    env = np.exp(-tt * 3.0) * np.minimum(1.0, tt / 0.012)
    tone = (
        0.5 * np.sin(2 * np.pi * f * tt)
        + 0.25 * np.sin(2 * np.pi * 2 * f * tt)
        + 0.10 * np.sin(2 * np.pi * 3 * f * tt)
    ) * env * 0.085
    pan = 0.35 + 0.3 * ((i * 7) % 10) / 10.0
    add(tone.astype(np.float32), pan, i * step)

# ---- soft tanpura-like drone (very quiet) ----
for freq, amp, pan in [(130.81, 0.035, 0.4), (196.0, 0.025, 0.6), (261.63, 0.018, 0.5)]:
    dr = amp * np.sin(2 * np.pi * freq * t) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.08 * t))
    L += dr * np.sqrt(1 - pan)
    R += dr * np.sqrt(pan)

# ---- gentle shaker (very quiet) ----
rng = np.random.default_rng(11)
for i in range(int(DUR / 0.5)):
    tt = np.arange(int(0.09 * SR)) / SR
    noise = rng.standard_normal(len(tt))
    # simple lowpass
    noise = np.convolve(noise, np.ones(6) / 6, mode="same")
    env = np.exp(-tt * 45) * np.minimum(1.0, tt / 0.004)
    hit = noise * env * (0.018 if i % 2 == 0 else 0.010)
    add(hit.astype(np.float32), 0.62 if i % 2 else 0.38, i * 0.5)

# ---- global fades ----
fade_in = np.minimum(1.0, t / 1.5)
fade_out = np.minimum(1.0, (DUR - t) / 2.5)
L *= fade_in * fade_out
R *= fade_in * fade_out

# normalize to soft level
peak = max(np.max(np.abs(L)), np.max(np.abs(R)))
scale = 0.32 / max(peak, 1e-6)
L *= scale
R *= scale
# add tiny room reverb (simple multi-tap echoes) for warmth
delay = int(0.11 * SR)
for d, g in [(delay, 0.22), (int(0.23 * SR), 0.14), (int(0.37 * SR), 0.09)]:
    Lm = np.concatenate([np.zeros(d, dtype=np.float32), L[:-d]])
    Rm = np.concatenate([np.zeros(d, dtype=np.float32), R[:-d]])
    L = L + g * Rm
    R = R + g * Lm
peak = max(np.max(np.abs(L)), np.max(np.abs(R)))
L *= 0.4 / peak
R *= 0.4 / peak

out = os.path.join(ROOT, "audio", "music.wav")
stereo = np.stack([L, R], axis=1)
pcm = (np.clip(stereo, -1, 1) * 32767).astype(np.int16)
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("music written:", out, "duration", round(len(t) / SR, 2))
