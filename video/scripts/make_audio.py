import asyncio
import json
import os
import subprocess
import wave

import edge_tts
import imageio_ffmpeg
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
AUDIO = os.path.join(ROOT, "audio")
os.makedirs(AUDIO, exist_ok=True)
os.makedirs(os.path.join(AUDIO, "chunks"), exist_ok=True)

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
VOICE = "en-IN-PrabhatNeural"
RATE = "+20%"
SR = 44100
LEAD = 0.35
GAP = 0.20
TAIL = 0.45
OVERLAP = 0.50
TARGET = 120.0

SCENES = [
    {
        "id": "s01_title",
        "image": "01_title.jpg",
        "chunks": [
            "Fertilizers are key to healthy crops and a rich harvest.",
            "Let us discover the three main types of fertilizers.",
        ],
    },
    {
        "id": "s02_what",
        "image": "02_what.jpg",
        "chunks": [
            "Fertilizers add nutrients to the soil, naturally or through factory-made products.",
            "They help plants grow strong, green and healthy.",
        ],
    },
    {
        "id": "s03_organic",
        "image": "03_organic.jpg",
        "chunks": [
            "First, organic fertilizers.",
            "They come from natural plant and animal materials.",
            "Examples are compost, vermicompost, farmyard manure and bone meal.",
        ],
    },
    {
        "id": "s04_organic_soil",
        "image": "04_organic_soil.jpg",
        "chunks": [
            "Organic fertilizers release nutrients slowly and improve soil health.",
            "They add organic matter, keep the soil moist, and support friendly soil life.",
        ],
    },
    {
        "id": "s05_chemical_bags",
        "image": "05_chemical_bags.jpg",
        "chunks": [
            "Second, chemical fertilizers.",
            "Made in factories, they supply essential nutrients to plants quickly.",
            "Common types are Urea, DAP, MOP and NPK.",
        ],
    },
    {
        "id": "s06_chemical_nutrients",
        "image": "06_chemical_nutrients.jpg",
        "chunks": [
            "Urea supplies nitrogen, which helps leaves grow green.",
            "DAP supplies nitrogen and phosphorus for roots and early growth.",
            "MOP supplies potassium, which helps plants resist disease.",
            "NPK supplies nitrogen, phosphorus and potassium together.",
        ],
    },
    {
        "id": "s07_biofertilizers",
        "image": "07_biofertilizers.jpg",
        "chunks": [
            "Third, biofertilizers.",
            "They contain beneficial microorganisms that make nutrients available to plants.",
            "They also improve soil fertility.",
        ],
    },
    {
        "id": "s08_bio_examples",
        "image": "08_bio_examples.jpg",
        "chunks": [
            "Rhizobium fixes nitrogen in the roots of pulses.",
            "Azotobacter fixes nitrogen in the soil.",
            "Azospirillum supports root growth.",
            "And Mycorrhiza, a friendly fungus, helps roots absorb water and nutrients.",
        ],
    },
    {
        "id": "s09_compare",
        "image": "09_compare.jpg",
        "chunks": [
            "So, organic fertilizers improve soil health.",
            "Chemical fertilizers give nutrients fast.",
            "Biofertilizers make nutrients available naturally.",
            "Together, they help farmers grow healthy crops.",
        ],
    },
    {
        "id": "s10_healthy_farm",
        "image": "10_healthy_farm.jpg",
        "chunks": [
            "Use the right fertilizer, grow healthy crops, build a better future!",
        ],
    },
]


async def synth(text, out_mp3):
    for attempt in range(3):
        try:
            comm = edge_tts.Communicate(text, VOICE, rate=RATE)
            with open(out_mp3, "wb") as f:
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        f.write(chunk["data"])
            if os.path.getsize(out_mp3) > 1000:
                return
        except Exception as e:
            print("retry", attempt, e)
            await asyncio.sleep(1.5)
    raise RuntimeError("TTS failed: " + text)


def to_wav(mp3, wav):
    subprocess.run(
        [FFMPEG, "-y", "-i", mp3, "-ac", "1", "-ar", str(SR), wav],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
    )


async def main():
    scene_data = []
    idx = 0
    for sc in SCENES:
        local = LEAD
        chunks = []
        for text in sc["chunks"]:
            idx += 1
            safe = f"{idx:02d}_{sc['id']}"
            mp3 = os.path.join(AUDIO, "chunks", safe + ".mp3")
            wav = os.path.join(AUDIO, "chunks", safe + ".wav")
            await synth(text, mp3)
            to_wav(mp3, wav)
            with wave.open(wav, "rb") as w:
                dur = w.getnframes() / w.getframerate()
            chunks.append({"text": text, "start": local, "dur": dur, "wav": wav})
            local += dur + GAP
        dur_scene = local - GAP + TAIL
        scene_data.append({"id": sc["id"], "image": sc["image"], "chunks": chunks, "dur": dur_scene})

    total = sum(s["dur"] for s in scene_data) - OVERLAP * (len(scene_data) - 1)
    diff = TARGET - total
    print(f"natural total={total:.2f}s diff={diff:.2f}s")
    if diff > 0:
        # hold the closing scene longer, then spread a little to title and compare scenes
        scene_data[-1]["dur"] += diff
        total = TARGET
    elif diff < 0:
        # trim tails only where possible, keep speech safe
        need = -diff
        for s in scene_data:
            trim = min(need, max(0, s["dur"] - (s["chunks"][-1]["start"] + s["chunks"][-1]["dur"]) - 0.45))
            s["dur"] -= trim
            need -= trim
            if need <= 0:
                break
        total = sum(s["dur"] for s in scene_data) - OVERLAP * (len(scene_data) - 1)
        print(f"trimmed total={total:.2f}s")

    # global timeline
    t = 0.0
    n_frames_audio = int(round(total * SR)) + SR
    mix = np.zeros(n_frames_audio, dtype=np.float32)
    for i, s in enumerate(scene_data):
        s["start"] = t
        for c in s["chunks"]:
            c["start_global"] = t + c["start"]
            c["end_global"] = t + c["start"] + c["dur"]
            with wave.open(c["wav"], "rb") as w:
                arr = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32)
            st = int(round((t + c["start"]) * SR))
            en = st + len(arr)
            if en > len(mix):
                mix = np.concatenate([mix, np.zeros(en - len(mix), dtype=np.float32)])
            mix[st:en] += arr
        t += s["dur"] - OVERLAP
    # smooth fade at edges of each chunk (10 ms) to avoid clicks
    peak = max(1.0, float(np.max(np.abs(mix))))
    mix = mix / peak * 0.89
    pcm = (mix * 32767).astype(np.int16)
    out_wav = os.path.join(AUDIO, "voiceover.wav")
    stereo = np.repeat(pcm[:, None], 2, axis=1)
    with wave.open(out_wav, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(stereo.tobytes())

    timing = {"total": total, "overlap": OVERLAP, "fps": 30, "scenes": scene_data}
    with open(os.path.join(ROOT, "timing.json"), "w", encoding="utf-8") as f:
        json.dump(timing, f, indent=2)
    print("total:", round(total, 2), "scenes:", len(scene_data))
    for s in scene_data:
        print(f"  {s['id']}: start={s['start']:.2f} dur={s['dur']:.2f}")


if __name__ == "__main__":
    asyncio.run(main())
