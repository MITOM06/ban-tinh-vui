import type { ItemName } from './game'

// Hình vẽ đồ vật bằng SVG (không dùng ảnh ngoài)
export function Item({ name, faded = false, size = 48 }: { name: ItemName; faded?: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={'item' + (faded ? ' faded' : '')} aria-hidden>
      {name === 'apple' && <>
        <path d="M50 30c-14-10-38-6-38 22 0 22 16 40 28 40 5 0 7-3 10-3s5 3 10 3c12 0 28-18 28-40 0-28-24-32-38-22z" fill="#ef3e36" />
        <path d="M30 40c-6 6-8 14-7 22" stroke="#ff9a8f" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M50 32c0-8 2-14 6-18" stroke="#7a4a1d" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M56 20c8-10 20-8 24-4-6 8-16 10-24 4z" fill="#3cb14a" />
      </>}
      {name === 'fish' && <>
        <path d="M70 50l24-18v36z" fill="#ff8a1f" />
        <ellipse cx="44" cy="50" rx="34" ry="24" fill="#ffa53a" />
        <path d="M36 28c6 10 6 34 0 44" stroke="#ff8a1f" strokeWidth="5" fill="none" />
        <circle cx="24" cy="44" r="6" fill="#fff" /><circle cx="23" cy="44" r="3" fill="#2a1a0a" />
      </>}
      {name === 'star' && <>
        <path d="M50 8l12 26 28 3-21 19 6 28-25-14-25 14 6-28-21-19 28-3z" fill="#ffd23f" stroke="#f5a300" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="42" cy="50" r="3.5" fill="#2a1a0a" /><circle cx="58" cy="50" r="3.5" fill="#2a1a0a" />
        <path d="M44 60q6 5 12 0" stroke="#2a1a0a" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>}
      {name === 'duck' && <>
        <ellipse cx="52" cy="66" rx="36" ry="22" fill="#ffd23f" />
        <circle cx="34" cy="38" r="18" fill="#ffd23f" />
        <path d="M16 38l-12 4 12 5z" fill="#ff8a1f" />
        <circle cx="30" cy="34" r="3.5" fill="#2a1a0a" />
        <path d="M50 60c10 10 26 10 32 0" stroke="#f5b800" strokeWidth="5" fill="none" strokeLinecap="round" />
      </>}
      {name === 'balloon' && <>
        <path d="M50 76q-4 10 2 20" stroke="#7d8a9a" strokeWidth="2.5" fill="none" />
        <ellipse cx="50" cy="40" rx="28" ry="34" fill="#3b82f6" />
        <path d="M46 74h8l-4 6z" fill="#2563eb" />
        <ellipse cx="38" cy="26" rx="6" ry="10" fill="#93c5fd" />
      </>}
    </svg>
  )
}

export type Mood = 'happy' | 'wow' | 'think' | 'sad'
// Linh vật: chú cú "Cú Bông"
export function Mascot({ mood = 'happy', size = 120 }: { mood?: Mood; size?: number }) {
  const closed = mood === 'happy'
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={'mascot m-' + mood} aria-hidden>
      <path d="M30 26l8 18M90 26l-8 18" stroke="#6a3fd1" strokeWidth="10" strokeLinecap="round" />
      <ellipse cx="60" cy="70" rx="42" ry="44" fill="#7c4dff" />
      <ellipse cx="60" cy="84" rx="26" ry="26" fill="#d9ccff" />
      <path d="M48 80q4 4 8 0M60 90q4 4 8 0M48 98q4 4 8 0" stroke="#b8a3ff" strokeWidth="3" fill="none" />
      {[40, 80].map(x => (
        <g key={x}>
          <circle cx={x} cy="54" r="16" fill="#fff" />
          {closed
            ? <path d={`M${x - 8} 56q8-9 16 0`} stroke="#2a1a0a" strokeWidth="4" fill="none" strokeLinecap="round" />
            : <circle cx={x + (mood === 'think' ? 4 : 0)} cy={mood === 'think' ? 50 : 55} r={mood === 'wow' ? 8 : 6} fill="#2a1a0a" />}
        </g>
      ))}
      <path d={mood === 'sad' ? 'M54 70l6 6 6-6' : 'M54 66l6 10 6-10z'} fill="#ff9f1c" stroke="#ff9f1c" strokeWidth="2" strokeLinejoin="round" />
      <ellipse cx="26" cy="68" rx="5" ry="3" fill="#ff8fb1" opacity=".8" />
      <ellipse cx="94" cy="68" rx="5" ry="3" fill="#ff8fb1" opacity=".8" />
    </svg>
  )
}

export function StarIcon({ on = true, size = 28 }: { on?: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <path d="M50 8l12 26 28 3-21 19 6 28-25-14-25 14 6-28-21-19 28-3z" fill={on ? '#ffd23f' : '#e6dcc7'} stroke={on ? '#f5a300' : '#d2c6ad'} strokeWidth="6" strokeLinejoin="round" />
    </svg>
  )
}

export function Bolt({ size = 22 }: { size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="#ffb703" stroke="#e08a00" strokeWidth="1.5" strokeLinejoin="round" /></svg>
}

export function Speaker({ off = false }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      {off ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M17 8a5 5 0 010 8M19.5 5a9 9 0 010 14" />}
    </svg>
  )
}

const CONFETTI = ['#ef3e36', '#ffd23f', '#3cb14a', '#3b82f6', '#7c4dff', '#ff8fb1']
export function Confetti() {
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 48 }, (_, i) => (
        <i key={i} style={{
          left: `${(i * 37) % 100}%`, background: CONFETTI[i % 6],
          animationDelay: `${(i % 12) * 0.12}s`, animationDuration: `${2.2 + (i % 5) * 0.35}s`,
          transform: `rotate(${i * 29}deg)`,
        }} />
      ))}
    </div>
  )
}
