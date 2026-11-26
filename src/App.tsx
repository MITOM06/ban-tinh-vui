import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Abacus, fromRods, toRods, type RodValue } from './Abacus'
import { Bolt, Confetti, Item, Mascot, Speaker, StarIcon, type Mood } from './art'
import { clipCount, hasSpeech, hasViVoice, onVoices, setMuted, speak, speakSeq, tone, voicesLoaded } from './audio'
import { FAST_MS, rnd, type ItemName } from './game'
import { apply, formulaSay, formulaText, genExpr, type Expr, type Skill } from './soroban'
import * as V from './voice'
import type { Mode } from './voice'
import { celebrate } from './fx'

// ---------- Lưu trên trình duyệt (localStorage) ----------
interface Log { at: number; skills: Skill[]; mode: Mode; correct: number; total: number; secs: number }
interface Save { stars: number; muted: boolean; skills: Skill[]; diff: 1 | 2 | 3; speed: number; history: Log[] }
const KEY = 'sorobe-v2'
// speed: số giây cho mỗi số trong Flash / Nghe tính / Tính trên bàn tính (thanh kéo ở màn chọn chế độ)
const DEF: Save = { stars: 0, muted: false, skills: [3], diff: 1, speed: 2.5, history: [] }
const SPEED_MIN = 0.5, SPEED_MAX = 6
const load = (): Save => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return DEF } }
const persist = (s: Save) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ẩn danh / bị chặn */ } }

const QUESTIONS = 10 // mỗi lượt 10 câu theo danh mục
const STICKERS: ItemName[] = ['star', 'apple', 'fish', 'duck', 'balloon']
const STAR_PER_STICKER = 10

const SKILLS: { id: Skill; name: string; ex: string; color: string }[] = [
  { id: 1, name: 'Đọc số', ex: '7', color: '#7c4dff' },
  { id: 2, name: 'Gạt số', ex: '46', color: '#9a5b2e' },
  { id: 3, name: 'Trực tiếp', ex: '3+1', color: '#2f9e44' },
  { id: 4, name: 'Bạn nhỏ +', ex: '3+4', color: '#f76707' },
  { id: 5, name: 'Bạn nhỏ −', ex: '6−4', color: '#d6336c' },
  { id: 6, name: 'Bạn lớn +', ex: '7+5', color: '#1c7ed6' },
  { id: 7, name: 'Bạn lớn −', ex: '12−5', color: '#0c8599' },
  { id: 8, name: 'Kết hợp', ex: '6+6', color: '#e03131' },
  { id: 9, name: 'Tới 99', ex: '25+38', color: '#5f3dc4' },
]
const MODES: { id: Mode; name: string; needs: (s: Skill[]) => boolean }[] = [
  { id: 'read', name: 'Đọc hạt', needs: s => s.includes(1) },
  { id: 'set', name: 'Gạt số', needs: s => s.includes(2) },
  { id: 'calc', name: 'Tính trên bàn tính', needs: s => s.some(x => x >= 3) },
  { id: 'column', name: 'Bài dọc', needs: s => s.some(x => x >= 3) },
  { id: 'flash', name: 'Flash anzan', needs: s => s.some(x => x >= 3) },
  { id: 'listen', name: 'Nghe tính', needs: s => s.some(x => x >= 3) },
]

type Screen = { s: 'home' } | { s: 'modes' } | { s: 'play'; mode: Mode } | { s: 'result'; mode: Mode; correct: number; bolts: number; secs: number } | { s: 'parent' }
type SetSave = (f: (s: Save) => Save) => void

export default function App() {
  const [save, setSave] = useState<Save>(load)
  const [screen, setScreen] = useState<Screen>({ s: 'home' })
  useEffect(() => { persist(save); setMuted(save.muted) }, [save])

  const finish = (mode: Mode, correct: number, bolts: number, secs: number) => {
    setSave(v => ({ ...v, stars: v.stars + correct + bolts, history: [{ at: Date.now(), skills: v.skills, mode, correct, total: QUESTIONS, secs }, ...v.history].slice(0, 60) }))
    setScreen({ s: 'result', mode, correct, bolts, secs })
  }
  const home = () => setScreen({ s: 'home' })

  if (screen.s === 'play') return <Play mode={screen.mode} skills={save.skills} diff={save.diff} speed={save.speed} onExit={home} onDone={(a, b, c) => finish(screen.mode, a, b, c)} />
  if (screen.s === 'result') return <Result {...screen} total={save.stars} onAgain={() => setScreen({ s: 'play', mode: screen.mode })} onHome={home} />
  if (screen.s === 'parent') return <Parent history={save.history} onExit={home} />
  if (screen.s === 'modes') return <Modes save={save} setSave={setSave} onBack={home} onStart={m => setScreen({ s: 'play', mode: m })} />
  return <Home save={save} setSave={setSave} onNext={() => setScreen({ s: 'modes' })} onParent={() => setScreen({ s: 'parent' })} />
}

// Thẻ chạm 2 lần: lần 1 nghe tên + ví dụ, lần 2 mới chọn (bé chưa đọc được chữ)
function useTapTwice() {
  const [focus, setFocus] = useState<string | null>(null)
  const tap = (id: string, say: string, act: () => void) => {
    if (focus === id) { act(); return }
    tone('tap'); setFocus(id); speak(say)
  }
  return [tap, focus] as const
}

function Home({ save, setSave, onNext, onParent }: { save: Save; setSave: SetSave; onNext: () => void; onParent: () => void }) {
  const [tap, focus] = useTapTwice()
  const toggle = (id: Skill) => setSave(v => ({ ...v, skills: v.skills.includes(id) ? v.skills.filter(x => x !== id) : [...v.skills, id].sort() }))
  const hold = useRef<number>()
  return (
    <main className="screen home">
      <header className="hero">
        <button className="mascot-btn" aria-label="Nghe cô chào" onClick={() => speak(V.HELLO)}><Mascot size={80} /></button>
        <div className="hero-t">
          <h1>Bàn Tính Vui</h1>
          <div className="total"><StarIcon size={26} /><b>{save.stars}</b></div>
        </div>
        <button className="round" aria-label="Bật tắt âm thanh" onClick={() => setSave(v => ({ ...v, muted: !v.muted }))}><Speaker off={save.muted} /></button>
      </header>

      <VoiceHelp />

      <nav className="skills">
        {SKILLS.map(sk => {
          const on = save.skills.includes(sk.id)
          return (
            <button key={sk.id} className={'skill' + (on ? ' on' : '') + (focus === 's' + sk.id ? ' focus' : '')} style={{ ['--c' as string]: sk.color }}
              aria-pressed={on} onClick={() => tap('s' + sk.id, V.SKILL_SAY[sk.id], () => { tone(on ? 'tap' : 'good'); toggle(sk.id) })}>
              <SkillPic id={sk.id} ex={sk.ex} />
              <span className="skill-name">{sk.name}</span>
              {on && <span className="tick" aria-hidden><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>}
            </button>
          )
        })}
      </nav>

      <div className="bottom">
        <section className="shelf" aria-label="Bộ sưu tập">
          {STICKERS.map((it, i) => {
            const open = save.stars >= (i + 1) * STAR_PER_STICKER
            return <span key={it} className={'sticker' + (open ? ' open' : '')}>{open ? <Item name={it} size={32} /> : <b>?</b>}</span>
          })}
        </section>
        <button className="go" aria-label="Tiếp" onClick={() => { if (!save.skills.length) { tone('bad'); speak(V.NEED_SKILL); return } tone('tap'); onNext() }}>
          <svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
      </div>
      {/* Phụ huynh: giữ 2 giây mới mở nhật ký, bé khó vô tình bấm */}
      <button className="parent" onPointerDown={() => { hold.current = window.setTimeout(onParent, 2000) }} onPointerUp={() => clearTimeout(hold.current)} onPointerLeave={() => clearTimeout(hold.current)}>
        Phụ huynh: giữ 2 giây
      </button>
    </main>
  )
}

// Máy chưa có giọng tiếng Việt: app im lặng (không đọc bằng giọng Anh) và hướng dẫn phụ huynh cài giọng
function VoiceHelp() {
  const [, force] = useState(0)
  const [waited, setWaited] = useState(false)
  useEffect(() => { const off = onVoices(() => force(x => x + 1)); const t = setTimeout(() => setWaited(true), 1500); return () => { off(); clearTimeout(t) } }, [])
  if (clipCount() > 0 || !hasSpeech() || hasViVoice() || (!voicesLoaded() && !waited)) return null
  const ua = navigator.userAgent
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  const mac = !ios && /Macintosh/.test(ua), android = /Android/.test(ua), win = /Windows/.test(ua)
  return (
    <details className="voice-help">
      <summary>Máy chưa có giọng đọc tiếng Việt. Phụ huynh bấm để xem cách cài</summary>
      {ios && <p>Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Việt → tải giọng <b>Linh</b>. Sau đó mở lại trang.</p>}
      {mac && <p>Cài đặt hệ thống → Trợ năng → Nội dung được đọc → Giọng hệ thống → Quản lý giọng nói… → Tiếng Việt → tải <b>Linh</b>. Thoát hẳn trình duyệt rồi mở lại. Hoặc mở app bằng <b>Microsoft Edge</b>: Edge có sẵn giọng nữ <b>HoaiMy</b> (cần mạng).</p>}
      {android && <p>Cài đặt → Hệ thống → Ngôn ngữ → Đầu ra văn bản thành giọng nói → Dịch vụ lời nói của Google → biểu tượng bánh răng → Cài đặt dữ liệu giọng nói → <b>Tiếng Việt</b> → tải về. Đường dẫn có thể khác tùy hãng máy. Sau đó tắt hẳn Chrome rồi mở lại.</p>}
      {win && <p>Mở app bằng <b>Microsoft Edge</b> để có giọng nữ <b>HoaiMy</b> (cần mạng). Hoặc Cài đặt → Thời gian và ngôn ngữ → Giọng nói → Thêm giọng → Tiếng Việt.</p>}
      {!ios && !mac && !android && !win && <p>Hãy cài giọng đọc tiếng Việt trong phần cài đặt chuyển văn bản thành giọng nói của máy, rồi mở lại trang.</p>}
      <p className="small">Khi chưa có giọng Việt, app sẽ im lặng thay vì đọc bằng giọng tiếng Anh.</p>
    </details>
  )
}

function SkillPic({ id, ex }: { id: Skill; ex: string }) {
  return <span className="skill-pic">{id <= 2 && <MiniRod value={id === 1 ? 7 : 6} />}<b className={ex.length > 4 ? 'sm' : ''}>{ex}</b></span>
}
// Hình 1 cột soroban nhỏ cho thẻ
function MiniRod({ value }: { value: number }) {
  const five = value >= 5, ones = value % 5
  return (
    <svg viewBox="0 0 30 72" width="22" height="52" aria-hidden>
      <rect x="13" y="0" width="4" height="72" fill="#c9a27a" />
      <rect x="0" y="20" width="30" height="4" fill="#6b3a17" />
      <rect x="3" y={five ? 11 : 1} width="24" height="8" rx="4" fill="#ef3e36" />
      {[0, 1, 2, 3].map(k => <rect key={k} x="3" y={k < ones ? 26 + k * 9 : 35 + k * 9} width="24" height="8" rx="4" fill={k < ones ? '#ffb703' : '#f5d58a'} />)}
    </svg>
  )
}

function Modes({ save, setSave, onBack, onStart }: { save: Save; setSave: SetSave; onBack: () => void; onStart: (m: Mode) => void }) {
  const [tap, focus] = useTapTwice()
  const list = MODES.filter(m => m.needs(save.skills))
  useEffect(() => { speak(V.PICK_MODE) }, [])
  return (
    <main className="screen modes-screen">
      <div className="top">
        <button className="round" aria-label="Quay lại" onClick={onBack}>
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <div className="diff" role="radiogroup" aria-label="Độ khó">
          {([1, 2, 3] as const).map(d => (
            <button key={d} role="radio" aria-checked={save.diff === d} className={save.diff === d ? 'on' : ''}
              onClick={() => { tone('tap'); setSave(v => ({ ...v, diff: d })); speak(V.DIFF_SAY[d - 1]) }}>
              {Array.from({ length: d }, (_, i) => <StarIcon key={i} size={20} />)}
            </button>
          ))}
        </div>
      </div>
      {list.some(m => m.id === 'flash' || m.id === 'listen' || m.id === 'calc') && (
        <label className="speed">
          <Turtle />
          {/* Kéo sang phải = nhanh hơn (ít giây hơn cho mỗi số) */}
          <input id="speed" type="range" min={-SPEED_MAX} max={-SPEED_MIN} step={0.25} value={-save.speed}
            aria-label="Tốc độ mỗi số" onChange={e => setSave(v => ({ ...v, speed: -Number(e.target.value) }))} />
          <Rabbit />
          <b>{save.speed.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} giây/số</b>
        </label>
      )}
      <nav className="mode-grid">
        {list.map(m => (
          <button key={m.id} className={'mode' + (focus === m.id ? ' focus' : '')} onClick={() => tap(m.id, V.MODE_SAY[m.id], () => { tone('good'); onStart(m.id) })}>
            <ModePic id={m.id} />
            <span>{m.name}</span>
            {focus === m.id && <span className="play-badge" aria-hidden><svg viewBox="0 0 24 24" width="20" height="20" fill="#fff"><path d="M8 5v14l11-7z" /></svg></span>}
          </button>
        ))}
      </nav>
    </main>
  )
}

const Turtle = () => <svg viewBox="0 0 40 28" width="40" height="28" aria-hidden><ellipse cx="18" cy="17" rx="13" ry="9" fill="#2f9e44" /><path d="M8 17h20M12 11l3 6 3-6 3 6 3-6" stroke="#1e6e30" strokeWidth="2" fill="none" /><circle cx="34" cy="17" r="5" fill="#69db7c" /><circle cx="35" cy="16" r="1.2" fill="#1f2d4a" /><rect x="8" y="23" width="5" height="4" rx="2" fill="#69db7c" /><rect x="22" y="23" width="5" height="4" rx="2" fill="#69db7c" /></svg>
const Rabbit = () => <svg viewBox="0 0 40 28" width="40" height="28" aria-hidden><ellipse cx="17" cy="19" rx="12" ry="7" fill="#e9ecef" stroke="#adb5bd" /><circle cx="30" cy="15" r="6" fill="#e9ecef" stroke="#adb5bd" /><ellipse cx="29" cy="5" rx="2.2" ry="6" fill="#e9ecef" stroke="#adb5bd" /><ellipse cx="34" cy="6" rx="2.2" ry="6" fill="#e9ecef" stroke="#adb5bd" /><circle cx="32" cy="14" r="1.2" fill="#1f2d4a" /><circle cx="5" cy="18" r="3" fill="#fff" stroke="#adb5bd" /></svg>

function ModePic({ id }: { id: Mode }) {
  const svg = (d: ReactNode) => <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden>{d}</svg>
  if (id === 'read') return svg(<><ellipse cx="32" cy="32" rx="27" ry="17" fill="#fff" stroke="#1f2d4a" strokeWidth="4" /><circle cx="32" cy="32" r="10" fill="#7c4dff" /><circle cx="35" cy="29" r="3" fill="#fff" /></>)
  if (id === 'set') return svg(<><rect x="6" y="8" width="52" height="48" rx="8" fill="#9a5b2e" /><rect x="11" y="13" width="42" height="38" rx="4" fill="#fff4dc" /><rect x="10" y="25" width="44" height="4" fill="#6b3a17" /><rect x="20" y="16" width="24" height="8" rx="4" fill="#ef3e36" /><rect x="20" y="31" width="24" height="8" rx="4" fill="#ffb703" /><rect x="20" y="41" width="24" height="8" rx="4" fill="#f5d58a" /></>)
  if (id === 'calc') return svg(<><rect x="2" y="18" width="40" height="42" rx="8" fill="#9a5b2e" /><rect x="7" y="23" width="30" height="32" rx="4" fill="#fff4dc" /><rect x="12" y="34" width="20" height="8" rx="4" fill="#ffb703" /><text x="50" y="20" textAnchor="middle" className="svgnum">+3</text></>)
  if (id === 'column') return svg(<><rect x="12" y="3" width="40" height="58" rx="6" fill="#fff" stroke="#1f2d4a" strokeWidth="3" /><text x="44" y="21" textAnchor="end" className="svgnum">5</text><text x="44" y="37" textAnchor="end" className="svgnum">+3</text><path d="M18 43h28" stroke="#1f2d4a" strokeWidth="3" /><text x="44" y="57" textAnchor="end" className="svgnum">?</text></>)
  if (id === 'flash') return svg(<path d="M36 4L12 36h16l-4 24 26-34H34z" fill="#ffd23f" stroke="#f5a300" strokeWidth="3" strokeLinejoin="round" />)
  return svg(<><path d="M24 10a15 15 0 0130 4c0 10-8 12-10 20-2 10-8 16-14 14" fill="none" stroke="#1f2d4a" strokeWidth="5" strokeLinecap="round" /><path d="M32 20a6 6 0 0112 2c0 4-4 6-6 8" fill="none" stroke="#1f2d4a" strokeWidth="4" strokeLinecap="round" /><path d="M10 26q-6 6 0 12M16 22q-10 10 0 20" stroke="#3b82f6" strokeWidth="3" fill="none" strokeLinecap="round" /></>)
}

// ---------- Màn luyện tập: 6 chế độ ----------
interface Q { expr: Expr; target: number }
const DIFF = { terms: [2, 3, 4], flashTerms: [2, 3, 5], readMax: [9, 20, 99], readShowMs: [0, 0, 2500] }

function makeQ(mode: Mode, skills: Skill[], diff: 1 | 2 | 3): Q {
  const i = diff - 1
  if (mode === 'read' || mode === 'set') {
    const t = rnd(mode === 'read' ? 0 : 1, DIFF.readMax[i])
    return { target: t, expr: { start: t, terms: [], answer: t, steps: [] } }
  }
  const expr = genExpr(skills, mode === 'flash' || mode === 'listen' ? DIFF.flashTerms[i] : DIFF.terms[i])
  return { target: expr.answer, expr }
}

// 3 lựa chọn: đáp án + lỗi hay gặp trên soroban (lệch 1, lệch 5, lệch 10)
function choicesFor(ans: number) {
  const c = new Set([ans])
  for (const d of [1, -1, 5, -5, 10, -10, 2, -2]) { if (c.size >= 3) break; const x = ans + d; if (x >= 0 && x <= 99 && Math.random() < 0.6) c.add(x) }
  while (c.size < 3) c.add(Math.max(0, Math.min(99, ans + rnd(-9, 9))))
  return [...c].sort(() => Math.random() - 0.5)
}
const termText = (op: string, n: number) => (op === '+' ? '+' : '−') + n
const termSay = (op: string, n: number) => [V.termLine(op, n)]
const TRASH = <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>

function Play({ mode, skills, diff, speed, onExit, onDone }: { mode: Mode; skills: Skill[]; diff: 1 | 2 | 3; speed: number; onExit: () => void; onDone: (correct: number, bolts: number, secs: number) => void }) {
  const [round, setRound] = useState(0)
  const [q, setQ] = useState(() => makeQ(mode, skills, diff))
  const [choices, setChoices] = useState(() => choicesFor(q.target))
  const [wrong, setWrong] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const [marks, setMarks] = useState<('star' | 'bolt' | 'try')[]>([])
  const [mood, setMood] = useState<Mood>('happy')
  const [hint, setHint] = useState<string | null>(null)
  const [rods, setRods] = useState<RodValue[]>(toRods(0, 2))
  const [step, setStep] = useState(0) // calc: số hạng đang làm; flash: số đang hiện
  const [phase, setPhase] = useState<'show' | 'answer'>(mode === 'flash' || mode === 'listen' ? 'show' : 'answer')
  const [peek, setPeek] = useState(true) // đọc hạt mức khó: bàn tính ẩn sau 2,5 giây
  const t0 = useRef(Date.now()), qStart = useRef(Date.now()), first = useRef(true)
  const calcTimer = useRef<number>()
  const [waitNext, setWaitNext] = useState(false) // calc: đang chờ hiện số hạng kế
  useEffect(() => () => clearTimeout(calcTimer.current), [])
  const value = fromRods(rods)
  const ex = q.expr

  // Bắt đầu mỗi câu: câu đầu tiên cô giới thiệu cách chơi
  useEffect(() => {
    qStart.current = Date.now()
    const intro = first.current ? [V.MODE_SAY[mode]] : []
    first.current = false
    setRods(toRods(0, 2)); setStep(0); setHint(null); setPeek(true); setPhase('answer'); setWaitNext(false); clearTimeout(calcTimer.current)
    const timers: number[] = []
    if (mode === 'read') {
      speak(...intro, V.ASK_READ)
      if (DIFF.readShowMs[diff - 1]) timers.push(window.setTimeout(() => setPeek(false), DIFF.readShowMs[diff - 1] + (intro.length ? 3000 : 0)))
    } else if (mode === 'set') speak(...intro, ...V.askSet(q.target))
    else if (mode === 'calc') speak(...intro, V.CALC_FIRST, V.saysNumber(ex.start))
    else if (mode === 'column') speak(...intro, V.ASK_SUM)
    else if (mode === 'listen') {
      // Cô đọc giới thiệu bình thường, sau đó đọc từng số cách nhau đúng "speed" giây; đọc xong mới cho chọn
      setPhase('show')
      speakSeq(intro, { onEnd: () => readListen() })
    } else if (mode === 'flash') {
      // Đợi cô nói xong rồi mới hiện số; mỗi số hiện "speed" giây theo thanh kéo
      setPhase('show')
      speakSeq([...intro, V.READY], {
        onEnd: () => {
          const ms = speed * 1000, all = ex.terms.length + 1
          for (let i = 0; i < all; i++) timers.push(window.setTimeout(() => { setStep(i + 1); tone('tap') }, 400 + i * ms))
          timers.push(window.setTimeout(() => { setStep(0); setPhase('answer'); speak(V.ASK_SUM); qStart.current = Date.now() }, 400 + all * ms))
        },
      })
    }
    return () => timers.forEach(clearTimeout)
  }, [q])

  // Nghe tính: nghỉ giữa các số = thanh kéo tốc độ (trừ đi ~1 giây là thời gian đọc một số)
  const readListen = () => {
    setPhase('show')
    speakSeq([V.saysNumber(ex.start), ...ex.terms.flatMap(t => termSay(t.op, t.n))], {
      gapMs: Math.max(150, speed * 1000 - 900),
      onEnd: () => { setPhase('answer'); qStart.current = Date.now(); speak(V.ASK_SUM) },
    })
  }

  const next = (ok: 'star' | 'bolt' | 'try') => {
    const nm = [...marks, ok]
    setMarks(nm)
    setTimeout(() => {
      if (round + 1 >= QUESTIONS) { onDone(nm.filter(m => m !== 'try').length, nm.filter(m => m === 'bolt').length, Math.round((Date.now() - t0.current) / 1000)); return }
      const nq = makeQ(mode, skills, diff)
      setRound(round + 1); setQ(nq); setChoices(choicesFor(nq.target)); setWrong([]); setSolved(false); setMood('happy')
    }, 1500)
  }
  const win = () => {
    const firstTry = wrong.length === 0
    const fast = firstTry && Date.now() - qStart.current < FAST_MS * (mode === 'calc' ? 2.5 : 1)
    tone('good'); setMood('wow'); setSolved(true); speak(V.praise(fast, firstTry)); celebrate(false)
    next(firstTry ? (fast ? 'bolt' : 'star') : 'try')
  }
  // Dạy bảo khi sai: nêu công thức (bạn nhỏ / bạn lớn...) của bước khó nhất
  const teach = () => {
    const st = ex.steps.find(s => s.focus && s.focus.kind !== 3) ?? ex.steps[0]
    if (st?.focus) { setHint(formulaText(st.focus)); return formulaSay(st.focus) }
    return mode === 'read' ? V.TEACH_READ : null
  }
  const choose = (c: number) => {
    if (solved || wrong.includes(c) || phase !== 'answer') return
    if (c === q.target) return win()
    tone('bad'); setMood('think'); setWrong([...wrong, c])
    const t = wrong.length === 0 ? teach() : null
    speak(V.encourage(), ...(t ? [t] : []))
  }
  const onRods = (r: RodValue[]) => {
    tone('tap'); setRods(r)
    if (mode !== 'calc' || solved || waitNext) return
    // Tự kiểm từng bước: hạt khớp kết quả tạm thì sang số hạng kế
    let expect = ex.start
    for (let i = 0; i < step; i++) expect = apply(expect, ex.terms[i])
    if (fromRods(r) !== expect) return
    if (step >= ex.terms.length) return win()
    const t = ex.terms[step], at = step + 1
    // Khen ngay, rồi chờ đúng "speed" giây mới hiện + đọc số hạng kế tiếp
    setHint(null); setWaitNext(true); speak(V.stepOk())
    clearTimeout(calcTimer.current)
    calcTimer.current = window.setTimeout(() => { setWaitNext(false); setStep(at); speak(...termSay(t.op, t.n)) }, speed * 1000)
  }
  const check = () => {
    if (solved) return
    if (value === q.target) return win()
    tone('bad'); setMood('think'); setWrong([...wrong, -1 - wrong.length])
    speak(...V.abacusNow(value), wrong.length === 0 ? V.TEACH_READ : V.encourage())
  }
  const calcHint = () => {
    const st = ex.steps[step - 1]
    if (st?.focus) { setHint(formulaText(st.focus)); speak(formulaSay(st.focus)) }
    else speak(V.CALC_FIRST, V.saysNumber(ex.start))
  }
  const sayAgain = () => {
    if (mode === 'read') speak(V.ASK_READ)
    else if (mode === 'set') speak(...V.askSet(q.target))
    else if (mode === 'listen') readListen()
    else if (mode === 'calc') { const t = ex.terms[step - 1]; speak(...(t ? termSay(t.op, t.n) : [V.CALC_FIRST, V.saysNumber(ex.start)])) }
    else speak(V.ASK_SUM)
  }

  const useChoices = mode === 'read' || mode === 'column' || mode === 'flash' || mode === 'listen'
  const onAbacus = mode === 'set' || mode === 'calc'
  const bubble = hint ?? (mode === 'calc' ? (step === 0 ? `Gạt ${ex.start}` : 'Gạt tiếp') : mode === 'set' ? `Gạt ${q.target}` : mode === 'flash' && phase === 'show' ? 'Nhìn kỹ!' : mode === 'read' ? 'Số mấy?' : 'Bằng mấy?')
  return (
    <main className={'screen play p-' + mode}>
      <TopBar onExit={onExit} marks={marks} onSay={sayAgain} />
      {useChoices && <TimerBar key={round + phase} paused={solved || phase !== 'answer'} />}

      <section className={'stage' + (onAbacus ? ' bare' : '')}>
        {mode === 'read' && <div className={'abacus-wrap' + (peek ? '' : ' hidden-ab')}><Abacus rods={toRods(q.target, q.target > 9 ? 2 : 1)} onChange={() => {}} labels={false} readOnly /></div>}
        {mode === 'column' && (
          <div className="column-sheet">
            <div>{ex.start}</div>
            {ex.terms.map((t, i) => <div key={i}>{termText(t.op, t.n)}</div>)}
            <hr /><div className="q">{solved ? q.target : '?'}</div>
          </div>
        )}
        {mode === 'flash' && (
          <div className="flash-card">{phase === 'show' && step > 0
            ? <span key={step} className="flash-num">{step === 1 ? ex.start : termText(ex.terms[step - 2].op, ex.terms[step - 2].n)}</span>
            : phase === 'show' ? <Bolt size={90} /> : <span className="flash-num q">?</span>}</div>
        )}
        {mode === 'listen' && <button className="listen" onClick={sayAgain} aria-label="Nghe lại"><Speaker /></button>}
        {mode === 'calc' && (
          <div className="tape">
            <i className={step === 0 ? 'now' : 'done'}>{ex.start}</i>
            {ex.terms.map((t, i) => <i key={i} className={i + 1 === step ? 'now' : i + 1 < step ? 'done' : 'later'}>{termText(t.op, t.n)}</i>)}
          </div>
        )}
        {mode === 'set' && <div className="tape"><i className="now">{q.target}</i></div>}
        {onAbacus && <div className="abacus-wrap"><Abacus rods={rods} onChange={onRods} /></div>}
      </section>

      <div className="ask">
        <Mascot mood={mood} size={58} />
        <div className={'bubble' + (hint ? ' hint' : '')}>{bubble}</div>
        {mode === 'calc' && <button className="round lamp" aria-label="Gợi ý" onClick={calcHint}>
          <svg viewBox="0 0 24 24" width="28" height="28" fill="#ffd23f" stroke="#e08a00" strokeWidth="1.6"><path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z" /></svg>
        </button>}
      </div>

      {useChoices && (
        <div className={'choices' + (phase !== 'answer' ? ' wait' : '')}>
          {choices.map((c, i) => (
            <button key={c} className={'choice c' + i + (wrong.includes(c) ? ' no' : '') + (solved && c === q.target ? ' yes' : '')} onClick={() => choose(c)}>{c}</button>
          ))}
        </div>
      )}
      {onAbacus && (
        <div className="row-actions">
          <button className="clear" aria-label="Xóa bàn" onClick={() => { tone('tap'); setRods(toRods(0, 2)); if (mode === 'calc') { setStep(0); setWaitNext(false); clearTimeout(calcTimer.current) } }}>{TRASH}</button>
          {mode === 'set' && <button className={'go' + (solved ? ' yes' : '')} onClick={check} aria-label="Xong">
            <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </button>}
        </div>
      )}
      {solved && <div className="pop" aria-hidden><StarIcon size={120} /></div>}
    </main>
  )
}

function TopBar({ onExit, marks, onSay }: { onExit: () => void; marks: string[]; onSay?: () => void }) {
  return (
    <div className="top">
      <button className="round" aria-label="Về trang chủ" onClick={onExit}>
        <svg viewBox="0 0 24 24" width="26" height="26" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <div className="track">
        {Array.from({ length: QUESTIONS }, (_, i) => (
          <span key={i} className={'slot' + (marks[i] ? ' done' : '') + (i === marks.length ? ' cur' : '')}>
            {marks[i] === 'bolt' ? <Bolt size={18} /> : <StarIcon size={18} on={marks[i] === 'star' || marks[i] === 'bolt'} />}
          </span>
        ))}
      </div>
      {onSay ? <button className="round" aria-label="Nghe lại" onClick={onSay}><Speaker /></button> : <span className="round ghost" />}
    </div>
  )
}

// Đồng hồ mềm: thanh tia chớp ngắn dần; hết giờ không phạt, chỉ mất tia chớp thưởng
function TimerBar({ paused }: { paused: boolean }) {
  return <div className={'timer' + (paused ? ' paused' : '')} aria-hidden><i style={{ animationDuration: FAST_MS + 'ms' }} /><Bolt /></div>
}

function Result({ correct, bolts, secs, total, onAgain, onHome }: { correct: number; bolts: number; secs: number; total: number; onAgain: () => void; onHome: () => void }) {
  const before = total - correct - bolts
  const unlocked = STICKERS.find((_, i) => before < (i + 1) * STAR_PER_STICKER && total >= (i + 1) * STAR_PER_STICKER)
  const nextAt = Math.ceil((total + 1) / STAR_PER_STICKER) * STAR_PER_STICKER
  const big = correct >= 9 ? 3 : correct >= 7 ? 2 : correct >= 4 ? 1 : 0
  useEffect(() => { tone('win'); if (big >= 2) celebrate(true); speak(V.resultLine(correct, QUESTIONS), ...(unlocked ? [V.UNLOCK] : [])) }, [])
  return (
    <main className="screen result">
      {big >= 2 && <Confetti />}
      <Mascot mood={big >= 2 ? 'happy' : 'wow'} size={130} />
      <div className="big-stars">{[0, 1, 2].map(i => <span key={i} style={{ animationDelay: i * 0.2 + 's' }}><StarIcon size={i === 1 ? 84 : 64} on={i < big} /></span>)}</div>
      <div className="facts">
        <span><StarIcon size={24} /> {correct}/{QUESTIONS}</span>
        <span><Bolt size={24} /> {bolts}</span>
        <span><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" /></svg> {secs}s</span>
      </div>
      {unlocked
        ? <div className="gift"><Item name={unlocked} size={88} /><b>Bạn mới!</b></div>
        : total < STICKERS.length * STAR_PER_STICKER && <div className="next"><StarIcon size={22} /> {total} / {nextAt}</div>}
      <div className="actions">
        <button className="btn again" aria-label="Chơi lại" onClick={onAgain}><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" /></svg></button>
        <button className="btn home" aria-label="Về trang chủ" onClick={onHome}><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l9-7 9 7M6 9.5V20h12V9.5" /></svg></button>
      </div>
    </main>
  )
}

// Nhật ký cho phụ huynh
function Parent({ history, onExit }: { history: Log[]; onExit: () => void }) {
  const name = (m: Mode) => MODES.find(x => x.id === m)?.name ?? m
  const sk = (s: Skill[]) => s.map(x => SKILLS.find(y => y.id === x)?.name).join(', ')
  return (
    <main className="screen parent-screen">
      <div className="top"><button className="round" aria-label="Đóng" onClick={onExit}><svg viewBox="0 0 24 24" width="26" height="26" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button><h2>Nhật ký luyện tập</h2></div>
      {history.length === 0 ? <p className="empty">Chưa có lượt nào. Kết quả mỗi lượt của bé sẽ hiện ở đây.</p> : (
        <ul className="log">
          {history.map((h, i) => (
            <li key={i}>
              <b>{new Date(h.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</b>
              <span>{name(h.mode)} · {sk(h.skills)}</span>
              <span className="score">{h.correct}/{h.total} · {h.secs}s</span>
            </li>
          ))}
        </ul>
      )}
      <p className="note">Dữ liệu chỉ lưu trên trình duyệt của máy này.</p>
    </main>
  )
}
