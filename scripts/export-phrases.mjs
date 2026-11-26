// Xuất toàn bộ câu app có thể đọc ra voice/phrases.json (để Mac mini thu âm)
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { writeFileSync, mkdirSync, rmSync } from 'node:fs'
execSync('npx esbuild src/voice.ts --bundle --format=esm --platform=node --outfile=.phrases.tmp.mjs --log-level=error')
const { allPhrases } = await import('../.phrases.tmp.mjs')
rmSync('.phrases.tmp.mjs')
const list = allPhrases().map(text => ({ id: createHash('sha1').update(text).digest('hex').slice(0, 12), text }))
mkdirSync('voice', { recursive: true })
writeFileSync('voice/phrases.json', JSON.stringify(list, null, 1) + '\n')
console.log(list.length, 'câu,', list.reduce((a, p) => a + p.text.length, 0), 'ký tự')
