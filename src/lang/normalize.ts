import { toHiragana } from 'wanakana'

/**
 * `norm` and `readingNorm` are always present. `altNorms` (build time, optional so older compiled content still loads)
 * are further spellings of the whole answer that the reading alone does not give: digits kept with counters in kana
 * (430えん), and numbers spelled out in kana (よんひゃくさんじゅうえん).
 */
export type AcceptedAnswer = { raw: string; norm: string; readingNorm: string; altNorms?: string[] }

export function normalizeAnswer(s: string): string {
  return toHiragana(s.normalize('NFKC').toLowerCase(), { convertLongVowelMark: false }).replace(/[\s。、，,．.！!？?「」『』…~〜・]/g, '')
}

/** Counter and unit kanji a learner may type next to a kana number, with each reading they can take. */
const COUNTERS: Record<string, string[]> = {
  円: ['えん'], 時: ['じ'], 分: ['ふん', 'ぷん'], 半: ['はん'], 枚: ['まい'], 個: ['こ'], 本: ['ほん', 'ぼん', 'ぽん'],
  人: ['にん'], 回: ['かい'], 日: ['にち'], 月: ['がつ'], 度: ['ど'], 番: ['ばん'], 階: ['かい'], 歳: ['さい'],
  杯: ['はい', 'ばい', 'ぱい'], 号: ['ごう'], 線: ['せん'], 口: ['ぐち'],
}
const MAX_VARIANTS = 64

/** Every way to read the counter kanji in an already-normalized input; empty when it has none. */
function counterVariants(n: string): string[] {
  let out = ['']
  let any = false
  for (const ch of n) {
    const readings = COUNTERS[ch]
    if (!readings) {
      out = out.map((s) => s + ch)
      continue
    }
    any = true
    out = out.flatMap((s) => readings.map((r) => s + r)).slice(0, MAX_VARIANTS)
  }
  return any ? out : []
}

export function matchAnswer(input: string, accepted: AcceptedAnswer[]): boolean {
  const n = normalizeAnswer(input)
  if (!n) return false
  const forms = (a: AcceptedAnswer): string[] => [a.norm, a.readingNorm, ...(a.altNorms ?? [])]
  if (accepted.some((a) => a.norm === n || a.readingNorm === n)) return true
  const variants = counterVariants(n)
  return accepted.some((a) => {
    const f = forms(a)
    return f.includes(n) || variants.some((v) => f.includes(v))
  })
}

const DIGIT_KANA = ['ぜろ', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう']
const HUNDREDS = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく']
const THOUSANDS = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん', 'はっせん', 'きゅうせん']

/** Standard reading of a whole number below 100 million (4桁 groups, 万 and 億 never drop いち). */
export function numberToKana(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n >= 1e8) throw new RangeError(`numberToKana: ${n}`)
  if (n === 0) return DIGIT_KANA[0]!
  const group = (g: number): string => {
    const th = Math.floor(g / 1000)
    const h = Math.floor((g % 1000) / 100)
    const t = Math.floor((g % 100) / 10)
    const o = g % 10
    return THOUSANDS[th]! + HUNDREDS[h]! + (t === 0 ? '' : (t === 1 ? '' : DIGIT_KANA[t]!) + 'じゅう') + (o === 0 ? '' : DIGIT_KANA[o]!)
  }
  const man = Math.floor(n / 10000)
  return (man ? group(man) + 'まん' : '') + group(n % 10000)
}

/**
 * Build-time alternates for an answer: the reading with each run of digit tokens kept as digits, and the reading
 * with each run spelled out in kana. `parts` are token surface/reading pairs. Only forms that differ from the
 * reading are returned.
 */
export function numberForms(parts: { surface: string; reading: string }[]): string[] {
  const kept: string[] = []
  const spoken: string[] = []
  let run = ''
  const flush = (): void => {
    if (!run) return
    kept.push(run)
    spoken.push(/^0\d/.test(run) || run.length > 8 ? run : numberToKana(Number(run)))
    run = ''
  }
  let hasDigits = false
  for (const p of parts) {
    const s = p.surface.normalize('NFKC')
    if (/^\d+$/.test(s)) {
      run += s
      hasDigits = true
      continue
    }
    flush()
    kept.push(p.reading)
    spoken.push(p.reading)
  }
  flush()
  if (!hasDigits) return []
  return [kept.join(''), spoken.join('')].map(normalizeAnswer)
}
