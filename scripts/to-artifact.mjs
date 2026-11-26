// Bỏ khung doctype/html/head/body vì Artifact tự bọc trang
import { readFileSync, writeFileSync } from 'node:fs'
let h = readFileSync('dist/index.html', 'utf8')
h = h.replace(/<!doctype html>/i, '').replace(/<\/?html[^>]*>/g, '').replace(/<\/?head>/g, '').replace(/<\/?body>/g, '')
  .replace(/<meta charset[^>]*>/, '').replace(/<meta name="viewport"[^>]*>/, '')
writeFileSync('dist/artifact.html', h.trim())
