// Nhúng audio thu sẵn (voice/manifest.json + voice/clips) vào bundle dạng base64 → src/clips.gen.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
let map = {}
if (existsSync('voice/manifest.json')) {
  const man = JSON.parse(readFileSync('voice/manifest.json', 'utf8'))
  for (const [text, file] of Object.entries(man)) {
    const p = 'voice/' + file
    if (existsSync(p)) map[text] = readFileSync(p).toString('base64')
  }
}
writeFileSync('src/clips.gen.ts', '// Tự sinh bởi scripts/embed-voice.mjs, không sửa tay\nexport const CLIPS: Record<string, string> = ' + JSON.stringify(map) + '\n')
console.log('Nhúng', Object.keys(map).length, 'clip')
