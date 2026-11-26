// Lõi soroban: phân loại từng bước gạt theo công thức (trực tiếp / bạn nhỏ / bạn lớn / kết hợp)
// và sinh phép tính chỉ dùng các nhóm kỹ năng bé đang bật.
import { numberWord as w } from './game'

// Nhóm kỹ năng theo danh mục: 1 Đọc số, 2 Gạt số, 3 Trực tiếp, 4 Bạn nhỏ (+), 5 Bạn nhỏ (−),
// 6 Bạn lớn (+), 7 Bạn lớn (−), 8 Kết hợp, 9 Hai chữ số đến 99
export type Skill = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9
export type StepKind = 3 | 4 | 5 | 6 | 7 | 8
export type Op = '+' | '-'
export interface Term { op: Op; n: number }

const parts = (d: number) => ({ h: d >= 5, e: d % 5 }) // h: hạt trên đang bật, e: số hạt dưới
const canAddDirect = (d: number, n: number) => { const a = parts(d), b = parts(n); return !(a.h && b.h) && a.e + b.e <= 4 }
const canSubDirect = (d: number, n: number) => { const a = parts(d), b = parts(n); return (!b.h || a.h) && b.e <= a.e }

// Một cột: cộng n (0–9) vào chữ số d. carry = 1 nếu phải +1 ở cột chục
function colAdd(d: number, n: number): { kind?: StepKind; carry: 0 | 1 } {
  if (n === 0) return { carry: 0 }
  if (d + n <= 9) return { kind: canAddDirect(d, n) ? 3 : 4, carry: 0 }
  return { kind: canSubDirect(d, 10 - n) ? 6 : 8, carry: 1 } // −(10−n) rồi chục +1
}
function colSub(d: number, n: number): { kind?: StepKind; borrow: 0 | 1 } {
  if (n === 0) return { borrow: 0 }
  if (d - n >= 0) return { kind: canSubDirect(d, n) ? 3 : 5, borrow: 0 }
  return { kind: canAddDirect(d, 10 - n) ? 7 : 8, borrow: 1 } // chục −1 rồi +(10−n)
}

export interface StepInfo { kinds: StepKind[]; focus?: { kind: StepKind; n: number; op: Op; tens: boolean } }
// Phân loại một bước "value op n" trên bàn tính 2 cột (làm cột chục trước, đơn vị sau). null = ra ngoài 0–99
export function classify(value: number, { op, n }: Term): StepInfo | null {
  const tv = Math.floor(value / 10), uv = value % 10, tn = Math.floor(n / 10), un = n % 10
  const kinds: StepKind[] = []
  let focus: StepInfo['focus']
  const note = (k: StepKind | undefined, digit: number, tens: boolean) => {
    if (!k) return
    kinds.push(k)
    if (!focus || (focus.kind === 3 && k !== 3)) focus = { kind: k, n: digit, op, tens }
  }
  if (op === '+') {
    const t = colAdd(tv, tn); if (t.carry) return null
    note(t.kind, tn, true)
    const u = colAdd(uv, un); note(u.kind, un, false)
    if (u.carry) { const c = colAdd(tv + tn, 1); if (c.carry) return null; if (c.kind && c.kind !== 3) kinds.push(c.kind) }
  } else {
    const t = colSub(tv, tn); if (t.borrow) return null
    note(t.kind, tn, true)
    const u = colSub(uv, un); note(u.kind, un, false)
    if (u.borrow) { const c = colSub(tv - tn, 1); if (c.borrow) return null; if (c.kind && c.kind !== 3) kinds.push(c.kind) }
  }
  return { kinds, focus }
}

export const apply = (v: number, t: Term) => (t.op === '+' ? v + t.n : v - t.n)

const rnd = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1))

export interface Expr { start: number; terms: Term[]; answer: number; steps: StepInfo[] }
// Sinh dãy tính: số đầu + (terms−1) bước, mọi bước chỉ dùng nhóm đang bật, có ít nhất một bước dùng công thức khó nhất được bật
export function genExpr(skills: Skill[], count: number): Expr {
  const allowed = new Set<StepKind>(skills.filter(s => s >= 3 && s <= 8) as StepKind[])
  // [PHỎNG ĐOÁN] luôn cho phép bước trực tiếp làm nền (bài bạn nhỏ/bạn lớn thật cũng xen bước trực tiếp),
  // nhưng mỗi dãy bắt buộc có ít nhất một bước dùng công thức bé đang luyện
  allowed.add(3)
  const two = skills.includes(9)
  const needsTens = [6, 7, 8].some(k => allowed.has(k as StepKind))
  const want: StepKind[] = [...allowed].filter(k => k !== 3)
  for (let attempt = 0; attempt < 400; attempt++) {
    let v = two ? rnd(10, 89) : needsTens ? rnd(0, attempt % 2 ? 9 : 19) : rnd(0, 9)
    const start = v
    const terms: Term[] = [], steps: StepInfo[] = []
    let ok = true
    for (let i = 1; i < count && ok; i++) {
      ok = false
      for (let tries = 0; tries < 80; tries++) {
        const t: Term = { op: Math.random() < 0.55 ? '+' : '-', n: two && Math.random() < 0.6 ? rnd(10, 89) : rnd(1, 9) }
        const info = classify(v, t)
        if (!info || info.kinds.length === 0 || !info.kinds.every(k => allowed.has(k))) continue
        // một chữ số mà chưa bật bạn lớn: giữ kết quả trong cột đơn vị
        if (!two && !needsTens && apply(v, t) > 9) continue
        terms.push(t); steps.push(info); v = apply(v, t); ok = true; break
      }
    }
    if (!ok) continue
    if (want.length && !steps.some(s => s.kinds.some(k => want.includes(k)))) continue
    return { start, terms, answer: v, steps }
  }
  // dự phòng an toàn: phép cộng trực tiếp đơn giản
  return { start: 1, terms: [{ op: '+', n: 2 }], answer: 3, steps: [{ kinds: [3] }] }
}

// ---------- Công thức hiển thị + câu cô đọc ----------
const sgn = (op: Op) => (op === '+' ? '+' : '−')
export function formulaText(f: NonNullable<StepInfo['focus']>): string {
  const { kind, n, op } = f
  const k = 10 - n
  switch (kind) {
    case 3: return `${sgn(op)}${n}`
    case 4: return `+${n} = +5 −${5 - n}`
    case 5: return `−${n} = +${5 - n} −5`
    case 6: return `+${n} = −${k} +10`
    case 7: return `−${n} = −10 +${k}`
    case 8: return op === '+' ? `+${n} = −${k} +10 · −${k} = +${5 - k} −5` : `−${n} = −10 +${k} · +${k} = +5 −${5 - k}`
  }
}
export function formulaSay(f: NonNullable<StepInfo['focus']>): string {
  const { kind, n, op } = f
  const k = 10 - n
  switch (kind) {
    case 3: return op === '+' ? `Cộng ${w(n)}: bé gạt thẳng vào luôn nha.` : `Trừ ${w(n)}: bé gạt bớt ra luôn nha.`
    case 4: return `Mẹo bạn nhỏ: cộng ${w(n)} là thêm năm, bớt ${w(5 - n)}.`
    case 5: return `Mẹo bạn nhỏ: trừ ${w(n)} là thêm ${w(5 - n)}, bớt năm.`
    case 6: return `Mẹo bạn lớn: cộng ${w(n)} là bớt ${w(k)}, thêm một ở cột chục.`
    case 7: return `Mẹo bạn lớn: trừ ${w(n)} là bớt một ở cột chục, thêm ${w(k)}.`
    case 8: return op === '+'
      ? `Mẹo kết hợp: cộng ${w(n)} là bớt ${w(k)} bằng bạn nhỏ, rồi thêm một ở cột chục.`
      : `Mẹo kết hợp: trừ ${w(n)} là bớt một ở cột chục, rồi thêm ${w(k)} bằng bạn nhỏ.`
  }
}

// Mọi câu mẹo có thể xuất hiện (để thu âm sẵn)
export function allFormulaSays(): string[] {
  const out = new Set<string>()
  for (let d = 0; d <= 9; d++) for (let n = 1; n <= 9; n++) for (const op of ['+', '-'] as Op[]) {
    const r = op === '+' ? colAdd(d, n) : colSub(d, n)
    if (r.kind) out.add(formulaSay({ kind: r.kind, n, op, tens: false }))
  }
  return [...out]
}
