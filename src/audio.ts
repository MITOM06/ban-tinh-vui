// Giọng đọc: ưu tiên audio thu sẵn (giọng nữ miền Nam Mỹ Duyên, VieNeu-TTS) nhúng trong file,
// thiếu câu nào thì dùng giọng tiếng Việt có sẵn trên máy (Web Speech API). Tiếng "ting" bằng WebAudio.
import { CLIPS } from './clips.gen'

let muted = false
let token = 0
export const setMuted = (m: boolean) => { muted = m; if (m) stopAll() }
export const isMuted = () => muted
export const clipCount = () => Object.keys(CLIPS).length

// ---------- WebAudio: dùng chung cho clip và tiếng ting ----------
let ctx: AudioContext | null = null
const audio = () => (ctx ??= new AudioContext())
// iOS chỉ cho phát âm thanh sau khi người dùng chạm: mở khóa AudioContext ở lần chạm đầu
const unlock = () => { try { const c = audio(); if (c.state !== 'running') c.resume() } catch { /* bỏ qua */ } }
addEventListener('pointerdown', unlock, { capture: true })

const buffers = new Map<string, Promise<AudioBuffer>>()
function clipBuffer(text: string): Promise<AudioBuffer> | null {
  const b64 = CLIPS[text]
  if (!b64) return null
  let p = buffers.get(text)
  if (!p) {
    // Giải mã khi cần lần đầu rồi giữ lại, không giải mã cả 400 câu lúc mở app
    const bin = atob(b64), bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    p = audio().decodeAudioData(bytes.buffer)
    buffers.set(text, p)
  }
  return p
}
let source: AudioBufferSourceNode | null = null
function stopAll() {
  token++
  try { source?.stop() } catch { /* đã dừng */ }
  source = null
  try { speechSynthesis.cancel() } catch { /* bỏ qua */ }
}

// ---------- Giọng có sẵn trên máy (dự phòng) ----------
let voices: SpeechSynthesisVoice[] = []
const listeners = new Set<() => void>()
function refreshVoices() {
  try { voices = speechSynthesis.getVoices() } catch { voices = [] }
  listeners.forEach(f => f())
}
try { refreshVoices(); speechSynthesis.addEventListener('voiceschanged', refreshVoices) } catch { /* không hỗ trợ */ }
export const onVoices = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }

// Chỉ nhận giọng tiếng Việt; ưu tiên giọng nữ (iOS/macOS: Linh, Windows: HoaiMy, Android: Google tiếng Việt)
const isVi = (v: SpeechSynthesisVoice) => /^vi([-_]|$)/i.test(v.lang) || /vietnam|tiếng việt/i.test(v.name)
function viVoice(): SpeechSynthesisVoice | undefined {
  const vs = voices.filter(isVi)
  return vs.find(v => /linh|hoaimy|hoài my|female|nữ/i.test(v.name)) ?? vs.find(v => v.localService) ?? vs[0]
}
export const hasSpeech = () => typeof speechSynthesis !== 'undefined'
export const hasViVoice = () => !!viVoice()
export const voicesLoaded = () => voices.length > 0

function tts(text: string, done: () => void) {
  const v = viVoice()
  if (!v) { done(); return } // không có giọng Việt: bỏ qua câu này thay vì đọc bằng giọng tiếng Anh
  try {
    const u = new SpeechSynthesisUtterance(text)
    u.voice = v
    u.lang = v.lang // một số máy bắt buộc lang khớp giọng
    u.rate = 0.88
    u.pitch = 1.1
    u.onend = done
    speechSynthesis.speak(u)
  } catch { done() }
}

// Đọc lần lượt nhiều câu; gọi lại sẽ ngắt câu đang đọc.
// gapMs: nghỉ giữa các câu (dùng cho thanh kéo tốc độ); onEnd: gọi khi đọc xong (kể cả khi tắt tiếng / không có giọng)
export function speakSeq(lines: string[], opts: { gapMs?: number; onEnd?: () => void } = {}) {
  stopAll()
  const my = token, gap = opts.gapMs ?? 120
  const finish = () => { if (my === token) opts.onEnd?.() }
  if (muted) { setTimeout(finish, 0); return }
  const next = (i: number) => {
    if (my !== token) return
    if (i >= lines.length) { finish(); return }
    const after = () => setTimeout(() => next(i + 1), i + 1 < lines.length ? gap : 0)
    const buf = clipBuffer(lines[i])
    if (!buf) { tts(lines[i], after); return }
    buf.then(b => {
      if (my !== token) return
      const c = audio(), s = c.createBufferSource()
      s.buffer = b
      s.connect(c.destination)
      s.onended = () => { if (source === s) source = null; after() }
      source = s
      s.start()
    }).catch(() => tts(lines[i], after))
  }
  next(0)
}
export const speak = (...lines: string[]) => speakSeq(lines)

export function tone(kind: 'good' | 'bad' | 'tap' | 'win') {
  if (muted) return
  try {
    const c = audio()
    const notes = { good: [660, 880], bad: [300, 240], tap: [520], win: [523, 659, 784, 1046] }[kind]
    notes.forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain()
      const t = c.currentTime + i * 0.11
      o.type = kind === 'bad' ? 'triangle' : 'sine'
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(kind === 'tap' ? 0.12 : 0.2, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
      o.connect(g).connect(c.destination)
      o.start(t); o.stop(t + 0.2)
    })
  } catch { /* không có audio */ }
}
