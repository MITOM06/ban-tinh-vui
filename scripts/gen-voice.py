# Tạo audio cho mọi câu trong voice/phrases.json bằng VieNeu-TTS (chạy trên Mac, Apple Silicon).
# Chạy trong thư mục VieNeu-TTS:  uv run --no-sync python /đường/dẫn/ban-tinh-vui/scripts/gen-voice.py /đường/dẫn/ban-tinh-vui
# Kết quả: voice/clips/<id>.aac (AAC ADTS mono 32 kbps, 24 kHz: không có vỏ m4a nên nhẹ hơn ~30%) + voice/manifest.json
import json, os, subprocess, sys, tempfile, time
from vieneu import Vieneu

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
VOICE = os.environ.get('VOICE', 'Mỹ Duyên')
phrases = json.load(open(os.path.join(ROOT, 'voice/phrases.json'), encoding='utf-8'))
clips = os.path.join(ROOT, 'voice/clips'); os.makedirs(clips, exist_ok=True)
manifest = {}
tts = Vieneu()  # nạp model 1 lần (~1 phút), dùng lại cho mọi câu
tmp = tempfile.mkdtemp()
t0 = time.time()
for i, p in enumerate(phrases):
    out = os.path.join(clips, p['id'] + '.aac')
    if not os.path.exists(out):
        wav = os.path.join(tmp, p['id'] + '.wav')
        tts.save(tts.infer(p['text'], voice=VOICE), wav)
        # Cắt khoảng lặng đầu/cuối nếu có ffmpeg, rồi nén AAC 32 kbps mono bằng afconvert có sẵn trên macOS
        src = wav
        if subprocess.run(['which', 'ffmpeg'], capture_output=True).returncode == 0:
            trimmed = wav[:-4] + '.t.wav'
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-af',
                            'silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_threshold=-45dB:stop_duration=0.25',
                            trimmed], check=True)
            src = trimmed
        subprocess.run(['afconvert', '-f', 'adts', '-d', 'aac@24000', '-b', '32000', '-c', '1', src, out], check=True)
    manifest[p['text']] = 'clips/' + p['id'] + '.aac'
    if i % 20 == 0:
        print(f"{i + 1}/{len(phrases)} {time.time() - t0:.0f}s  {p['text']}", flush=True)
json.dump(manifest, open(os.path.join(ROOT, 'voice/manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
size = sum(os.path.getsize(os.path.join(clips, f)) for f in os.listdir(clips))
print(f"Xong {len(manifest)} câu, {size / 1024:.0f} KB, {time.time() - t0:.0f}s")
