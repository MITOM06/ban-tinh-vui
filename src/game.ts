// Tiện ích chung: đọc số tiếng Việt, số ngẫu nhiên, đồ vật trang trí
export type ItemName = 'apple' | 'fish' | 'star' | 'duck' | 'balloon'
export const ITEMS: ItemName[] = ['apple', 'fish', 'star', 'duck', 'balloon']

const WORDS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín', 'mười']
// Đọc số 0–99: 15 "mười lăm", 21 "hai mươi mốt", 24 "hai mươi tư", 25 "hai mươi lăm"
export function numberWord(n: number): string {
  if (n <= 10) return WORDS[n]
  const t = Math.floor(n / 10), u = n % 10
  const head = t === 1 ? 'mười' : WORDS[t] + ' mươi'
  if (u === 0) return head
  const tail = u === 5 ? 'lăm' : u === 1 && t > 1 ? 'mốt' : u === 4 && t > 1 ? 'tư' : WORDS[u]
  return head + ' ' + tail
}

export const rnd = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1))
export const FAST_MS = 8000 // đúng ngay lần đầu dưới 8 giây được thêm tia chớp
