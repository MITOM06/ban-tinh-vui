// Giọng đọc tiếng Việt có sẵn trên máy (Web Speech API) + tiếng "ting" bằng WebAudio
let muted = false
export const setMuted = (m: boolean) => { muted = m; if (m) { token++; try { speechSynthesis.cancel() } catch { /* bỏ qua */ } } }
export const isMuted = () => muted

// Danh sách giọng tải bất đồng bộ (Chrome/Android): lưu lại và báo cho UI khi có thay đổi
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
  return vs.find(v => /linh|hoaimy|hoài my|an\b|female|nữ/i.test(v.name)) ?? vs.find(v => v.localService) ?? vs[0]
}
export const hasSpeech = () => typeof speechSynthesis !== 'undefined'
export const hasViVoice = () => !!viVoice()
export const voicesLoaded = () => voices.length > 0

let token = 0
// Đọc lần lượt nhiều câu; gọi lại sẽ ngắt câu đang đọc
export function speak(...lines: string[]) {
  const my = ++token
  try { speechSynthesis.cancel() } catch { /* bỏ qua */ }
  if (muted) return
  if (!viVoice()) { refreshVoices(); if (!viVoice()) return }
  const next = (i: number) => {
    if (my !== token || i >= lines.length) return
    tts(lines[i], () => next(i + 1))
  }
  next(0)
}

function tts(text: string, done: () => void) {
  try {
    const u = new SpeechSynthesisUtterance(text)
    const v = viVoice()!
    u.voice = v
    u.lang = v.lang // một số máy bắt buộc lang khớp giọng
    u.rate = 0.88 // chậm, mềm cho trẻ nhỏ
    u.pitch = 1.1
    u.onend = done
    speechSynthesis.speak(u)
  } catch { done() }
}

let ctx: AudioContext | null = null
export function tone(kind: 'good' | 'bad' | 'tap' | 'win') {
  if (muted) return
  try {
    ctx ??= new AudioContext()
    const notes = { good: [660, 880], bad: [300, 240], tap: [520], win: [523, 659, 784, 1046] }[kind]
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain()
      const t = ctx!.currentTime + i * 0.11
      o.type = kind === 'bad' ? 'triangle' : 'sine'
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
      o.connect(g).connect(ctx!.destination)
      o.start(t); o.stop(t + 0.2)
    })
  } catch { /* không có audio */ }
}
