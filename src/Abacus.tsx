// Bàn tính soroban: mỗi cột có 1 hạt trên (= 5) và 4 hạt dưới (= 1 mỗi hạt)
const S = 36 // khoảng cách 1 ô hạt
const BH = 32 // chiều cao hạt
const RW = 92 // bề rộng 1 cột
const BEAM = 84 // vị trí xà ngang
const H = 290

export interface RodValue { five: boolean; ones: number }
export const toRods = (n: number, rods: number): RodValue[] =>
  Array.from({ length: rods }, (_, i) => {
    const d = Math.floor(n / 10 ** (rods - 1 - i)) % 10
    return { five: d >= 5, ones: d % 5 }
  })
export const fromRods = (r: RodValue[]) => r.reduce((acc, x) => acc * 10 + (x.five ? 5 : 0) + x.ones, 0)

export function Abacus({ rods, onChange, labels = true, readOnly = false }: { rods: RodValue[]; onChange: (r: RodValue[]) => void; labels?: boolean; readOnly?: boolean }) {
  const W = rods.length * RW + 24
  const set = (i: number, v: RodValue) => { if (!readOnly) onChange(rods.map((r, j) => (j === i ? v : r))) }
  return (
    <svg className={'abacus' + (readOnly ? ' ro' : '')} viewBox={`0 0 ${W} ${H + (labels ? 40 : 0)}`} role="img" aria-label="Bàn tính">
      <rect x="0" y="0" width={W} height={H} rx="18" fill="#9a5b2e" />
      <rect x="12" y="12" width={W - 24} height={H - 24} rx="8" fill="#fff4dc" />
      {rods.map((r, i) => {
        const cx = 12 + RW * i + RW / 2
        // hạt dưới thứ k (0 = sát xà): bật thì sát xà, tắt thì tụt xuống 1 ô
        const earthY = (k: number) => BEAM + 14 + S * k + (k < r.ones ? 0 : S)
        return (
          <g key={i}>
            <rect x={cx - 4} y="12" width="8" height={H - 24} fill="#c9a27a" />
            {/* hạt trên: tắt ở sát mép trên, bật thì hạ xuống chạm xà */}
            <g className="bead" style={{ transform: `translateY(${r.five ? 46 : 16}px)` }}
              onClick={() => set(i, { ...r, five: !r.five })}>
              <rect x={cx - 40} y="0" width="80" height={BH + 4} fill="transparent" />
              <path d={bead(cx)} fill={r.five ? '#ef3e36' : '#f28b6b'} />
              <ellipse cx={cx - 14} cy={9} rx="9" ry="4" fill="#fff" opacity=".45" />
            </g>
            {[0, 1, 2, 3].map(k => (
              <g key={k} className="bead" style={{ transform: `translateY(${earthY(k)}px)` }}
                onClick={() => set(i, { ...r, ones: k < r.ones ? k : k + 1 })}>
                <rect x={cx - 40} y="-2" width="80" height={BH + 4} fill="transparent" />
                <path d={bead(cx)} fill={k < r.ones ? '#ffb703' : '#f5d58a'} />
                <ellipse cx={cx - 14} cy={9} rx="9" ry="4" fill="#fff" opacity=".5" />
              </g>
            ))}
            {labels && <text x={cx} y={H + 30} textAnchor="middle" className="rodlabel">
              {(r.five ? 5 : 0) + r.ones}
            </text>}
          </g>
        )
      })}
      <rect x="12" y={BEAM} width={W - 24} height="12" fill="#6b3a17" />
      {rods.map((_, i) => <circle key={i} cx={12 + RW * i + RW / 2} cy={BEAM + 6} r="3" fill="#fff4dc" />)}
    </svg>
  )
}

// Hạt hình thoi bo tròn giống soroban thật
function bead(cx: number) {
  const w = 38
  return `M${cx - w} ${BH / 2} Q${cx - w + 6} 0 ${cx - 10} 0 H${cx + 10} Q${cx + w - 6} 0 ${cx + w} ${BH / 2} Q${cx + w - 6} ${BH} ${cx + 10} ${BH} H${cx - 10} Q${cx - w + 6} ${BH} ${cx - w} ${BH / 2}Z`
}
