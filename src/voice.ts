// Kho câu nói của "cô" (giọng nữ miền Nam): giới thiệu, câu hỏi, khen, dạy, động viên, kết quả.
// Đọc bằng giọng tiếng Việt có sẵn trên máy (Web Speech API).
import { numberWord } from './game'
import { allFormulaSays, type Skill } from './soroban'

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
export const saysNumber = (n: number) => cap(numberWord(n))

export const HELLO = 'Chào bé! Hôm nay bé muốn luyện gì nè? Bé chạm vào một thẻ để nghe cô nói, chạm lần nữa để chọn nha.'
export const PICK_MODE = 'Giờ bé chọn cách chơi nha. Chạm để nghe, chạm lần nữa để bắt đầu.'
export const NEED_SKILL = 'Bé chọn ít nhất một thẻ trước nha.'

// Tên nhóm kỹ năng + một ví dụ (đọc khi bé chạm thẻ lần đầu)
export const SKILL_SAY: Record<Skill, string> = {
  1: 'Đọc số. Bé nhìn hạt trên bàn tính rồi nói ra số. Ví dụ: một hạt đỏ và hai hạt vàng là bảy.',
  2: 'Gạt số. Cô đọc số, bé gạt hạt cho đúng. Ví dụ: bốn mươi sáu.',
  3: 'Cộng trừ trực tiếp. Thêm hoặc bớt hạt có sẵn. Ví dụ: ba cộng một bằng bốn.',
  4: 'Bạn nhỏ cộng. Ví dụ: ba cộng bốn, mình thêm năm rồi bớt một.',
  5: 'Bạn nhỏ trừ. Ví dụ: sáu trừ bốn, mình thêm một rồi bớt năm.',
  6: 'Bạn lớn cộng. Ví dụ: bảy cộng năm, mình bớt năm rồi thêm một ở cột chục.',
  7: 'Bạn lớn trừ. Ví dụ: mười hai trừ năm, mình bớt một ở cột chục rồi thêm năm.',
  8: 'Kết hợp bạn lớn và bạn nhỏ. Ví dụ: sáu cộng sáu bằng mười hai.',
  9: 'Hai chữ số tới chín mươi chín. Làm cột chục trước, cột đơn vị sau. Ví dụ: hai mươi lăm cộng ba mươi tám.',
}

export type Mode = 'read' | 'set' | 'calc' | 'column' | 'flash' | 'listen'
export const MODE_SAY: Record<Mode, string> = {
  read: 'Đọc hạt. Bé nhìn bàn tính rồi chọn số đúng nha.',
  set: 'Gạt số. Cô đọc số, bé gạt trên bàn tính rồi bấm nút xanh nha.',
  calc: 'Tính trên bàn tính. Số hiện từng cái, bé gạt theo từng bước nha.',
  column: 'Bài dọc. Bé tính dãy số xếp hàng dọc rồi chọn kết quả nha.',
  flash: 'Flash anzan. Số hiện ra rồi biến mất, bé tưởng tượng bàn tính trong đầu và tính nha.',
  listen: 'Nghe tính. Bé nghe cô đọc phép tính, nhẩm trong đầu rồi chọn kết quả nha.',
}

export const ASK_READ = 'Bàn tính đang là số mấy?'
export const ASK_SUM = 'Kết quả là mấy?'
export const READY = 'Bé sẵn sàng chưa? Nhìn kỹ nha!'
export const CALC_FIRST = 'Bé gạt số đầu tiên nha.'
export const DIFF_SAY = ['Mức dễ nha.', 'Mức vừa nha.', 'Mức khó nha!']
// Mỗi số hạng là một câu liền ("Thêm năm") để đọc tự nhiên khi thu sẵn
export const termLine = (op: string, n: number) => `${op === '+' ? 'Thêm' : 'Bớt'} ${numberWord(n)}.`
export const askSet = (n: number) => ['Bé gạt số', saysNumber(n)]
export const abacusNow = (n: number) => ['Chưa đúng nè. Bàn tính đang là', saysNumber(n)]
export const TEACH_READ = 'Mỗi hạt vàng là một, hạt đỏ là năm. Cột bên trái là hàng chục nha.'

export const PRAISE = ['Giỏi quá trời luôn!', 'Đúng rồi nè!', 'Hoan hô bé!', 'Bé thông minh quá!', 'Tuyệt vời luôn đó!']
export const PRAISE_FAST = ['Nhanh như chớp luôn nè!', 'Oa, vừa nhanh vừa đúng!']
export const PRAISE_RETRY = ['Đúng rồi nè! Bé không bỏ cuộc, giỏi lắm!', 'Đó, bé làm được rồi nè!']
export const ENCOURAGE = ['Hông sao đâu, mình thử lại nha!', 'Gần đúng rồi đó, bé thử lần nữa nha!', 'Bé cố lên, cô tin bé làm được mà!']
export const STEP_OK = ['Đúng rồi!', 'Giỏi!', 'Tiếp nè!']
export const UNLOCK = 'Ồ! Bé có thêm một người bạn mới trong bộ sưu tập nè!'

export const praise = (fast: boolean, first: boolean) => pick(fast ? PRAISE_FAST : first ? PRAISE : PRAISE_RETRY)
export const encourage = () => pick(ENCOURAGE)
export const stepOk = () => pick(STEP_OK)

export function resultLine(correct: number, total: number) {
  const r = correct / total
  if (r >= 0.9) return 'Hoan hô! Bé làm đúng gần hết luôn. Giỏi quá trời!'
  if (r >= 0.6) return 'Bé làm tốt lắm nè. Chơi thêm lượt nữa là giỏi hơn nữa nha!'
  return 'Bé đã cố gắng lắm rồi. Mình chơi lại nha, cô ở đây với bé nè!'
}

// Toàn bộ câu app có thể đọc: dùng để thu sẵn audio (scripts/gen-voice.py chạy trên Mac mini)
export function allPhrases(): string[] {
  const out = new Set<string>([HELLO, PICK_MODE, NEED_SKILL, ASK_READ, ASK_SUM, READY, CALC_FIRST, TEACH_READ, UNLOCK,
    'Bé gạt số', 'Chưa đúng nè. Bàn tính đang là',
    ...Object.values(SKILL_SAY), ...Object.values(MODE_SAY), ...DIFF_SAY, ...PRAISE, ...PRAISE_FAST, ...PRAISE_RETRY, ...ENCOURAGE, ...STEP_OK,
    ...allFormulaSays()])
  for (let n = 0; n <= 99; n++) { out.add(saysNumber(n)); if (n > 0) { out.add(termLine('+', n)); out.add(termLine('-', n)) } }
  for (const r of [1, 0.7, 0.2]) out.add(resultLine(r * 10, 10))
  return [...out]
}
