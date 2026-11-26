// Đóng gói bản web cài được (PWA): mở 1 lần có mạng, sau đó chạy offline, "Thêm vào MH chính" trên iPhone
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
mkdirSync('dist-pwa', { recursive: true })
let h = readFileSync('dist/index.html', 'utf8')
const head = `<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Bàn Tính Vui">
<script>if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js')</script>`
h = h.replace('</title>', '</title>\n' + head)
writeFileSync('dist-pwa/index.html', h)
const ver = Date.now().toString(36)
writeFileSync('dist-pwa/sw.js', `const C='btv-${ver}';const F=['./','index.html','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).catch(()=>caches.match('index.html'))))});`)
writeFileSync('dist-pwa/manifest.webmanifest', JSON.stringify({ name: 'Bàn Tính Vui', short_name: 'Bàn Tính Vui', start_url: './', display: 'standalone', orientation: 'portrait', background_color: '#6cc6ff', theme_color: '#6cc6ff', lang: 'vi', icons: [{ src: 'icon-180.png', sizes: '180x180', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }, null, 1))
for (const s of [180, 512]) copyFileSync(`scripts/icon-${s}.png`, `dist-pwa/icon-${s}.png`)
