# Giọng đọc thu sẵn

- `phrases.json`: mọi câu app có thể đọc (tạo bằng `npm run phrases`).
- `clips/*.m4a` + `manifest.json`: audio giọng Mỹ Duyên (VieNeu-TTS v3 Turbo), AAC mono 32 kbps.
- Tạo lại trên Mac: trong thư mục VieNeu-TTS chạy
  `uv run --no-sync python <repo>/scripts/gen-voice.py <repo>`
- `npm run build` tự nhúng clip vào file HTML; câu nào thiếu clip sẽ dùng giọng có sẵn trên máy.
