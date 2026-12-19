import imageio_ffmpeg, subprocess, os, wave, numpy as np, hashlib
ff = imageio_ffmpeg.get_ffmpeg_exe()
root = 'video'
wav = root+'/audio/_mix2_norm.wav'

# 1) Extract current mp4 audio and compare to the wav (RMS + peak)
subprocess.run([ff, '-y', '-loglevel', 'error', '-i', root+'/types-of-fertilizers.mp4', '-vn', '-ac', '2', '-ar', '44100', root+'/audio/_current.mp4.wav'], check=True)
def stats(p):
    w = wave.open(p, 'rb')
    a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32).reshape(-1, w.getnchannels())
    return float(np.max(np.abs(a))), float(20*np.log10(np.sqrt(np.mean(a**2))/32768))
print('source wav peak/rms:', stats(wav))
print('mp4 audio peak/rms:', stats(root+'/audio/_current.mp4.wav'))

# 2) Build a fresh MP4 with MP3 audio instead of AAC
tmp = root+'/types-of-fertilizers-mp3audio.mp4'
subprocess.run([ff, '-y', '-loglevel', 'warning',
    '-i', root+'/types-of-fertilizers.mp4',
    '-i', wav,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'copy', '-c:a', 'libmp3lame', '-b:a', '192k', '-ar', '44100', '-ac', '2',
    '-metadata:s:a:0', 'language=eng', '-metadata:s:a:0', 'title=English narration with music',
    '-disposition:v:0', 'default', '-disposition:a:0', 'default',
    '-movflags', '+faststart', '-shortest', tmp], check=True)
os.replace(tmp, root+'/types-of-fertilizers.mp4')

# 3) Also build an AVI (H.264 + MP3) as a fallback for players
subprocess.run([ff, '-y', '-loglevel', 'warning',
    '-i', root+'/types-of-fertilizers.mp4',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-c:a', 'libmp3lame', '-b:a', '192k', '-ar', '44100', '-ac', '2',
    '-movflags', '+faststart', root+'/types-of-fertilizers-audio.avi'], check=True)

# 4) Refresh the separate MP3
subprocess.run([ff, '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '192k', root+'/types-of-fertilizers-audio.mp3'], check=True)

# verify final mp4
p = subprocess.run([ff, '-hide_banner', '-i', root+'/types-of-fertilizers.mp4'], capture_output=True, text=True)
print('\n'.join([l.strip() for l in p.stderr.splitlines() if 'Duration' in l or 'Stream' in l]))
print('files:', os.listdir(root))
EOF