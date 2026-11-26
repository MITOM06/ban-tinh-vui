# Giọng đọc thu sẵn

- `phrases.json`: mọi câu app có thể đọc (tạo bằng `npm run phrases`).
- `clips/*.aac` + `manifest.json`: audio giọng Mỹ Duyên (VieNeu-TTS v3 Turbo), AAC ADTS mono 32 kbps (bỏ vỏ m4a cho nhẹ). Lưu ý: model đôi khi kéo dài hoặc cắt cụt số ngắn, nên nghe lại và tạo lại clip lỗi.
- Tạo lại trên Mac: trong thư mục VieNeu-TTS chạy
  `uv run --no-sync python <repo>/scripts/gen-voice.py <repo>`
- `npm run build` tự nhúng clip vào file HTML; câu nào thiếu clip sẽ dùng giọng có sẵn trên máy.
