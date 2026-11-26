# Bàn Tính Vui

App luyện soroban tự do cho bé 5 tuổi (React + TypeScript + Vite). Build ra 1 file HTML chạy offline, có bản PWA để cài lên điện thoại.

```bash
npm ci
npm run dev        # chạy thử
npm run build      # dist/index.html: 1 file HTML chạy offline
npm run build:pwa  # dist-pwa/: bản PWA (service worker + manifest) để deploy
```

- `src/soroban.ts`: phân loại từng bước gạt (trực tiếp, bạn nhỏ, bạn lớn, kết hợp) và sinh phép tính theo nhóm kỹ năng.
- `src/fx.ts`: nền trời + pháo sáng bằng WebGPU, tự tắt nếu máy không hỗ trợ.
- Giọng đọc: giọng tiếng Việt có sẵn trên máy (Web Speech API).
- Dữ liệu lưu localStorage trên trình duyệt.
