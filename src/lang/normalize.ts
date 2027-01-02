import { toHiragana } from 'wanakana'

/**
 * `norm` and `readingNorm` are always present. `altNorms` (build time, optional so older compiled content still loads)
 * are further spellings of the whole answer that the reading alone does not give: digits kept with counters in kana
 * (430えん), and numbers spelled out in kana (よんひゃくさんじゅうえん). `segs` (build time, optional): for each
 * token of the answer in order, every normalized spelling it may be typed in (as written, its kana, other standard
 * kanji forms of the same word); present only when it allows more than `norm` and `readingNorm` do.
 */
export type AcceptedAnswer = { raw: string; norm: string; readingNorm: string; altNorms?: string[]; segs?: string[][] }

const normMemo = new Map<string, string>()
const NORM_MEMO_MAX = 200_000

/** Memoized (the content build normalizes the same short strings many times); the memo is cleared when it gets large. */
export function normalizeAnswer(s: string): string {
  let out = normMemo.get(s)
  if (out === undefined) {
    out = toHiragana(s.normalize('NFKC').toLowerCase(), { convertLongVowelMark: false }).replace(/[\s。、，,．.！!？?「」『』…~〜・()（）[\]［］{}｛｝【】〔〕〈〉《》]/g, '')
    if (normMemo.size >= NORM_MEMO_MAX) normMemo.clear()
    normMemo.set(s, out)
  }
  return out
}

/** Counter and unit kanji a learner may type next to a kana number, with each reading they can take. */
const COUNTERS: Record<string, string[]> = {
  円: ['えん'], 時: ['じ'], 分: ['ふん', 'ぷん'], 半: ['はん'], 枚: ['まい'], 個: ['こ'], 本: ['ほん', 'ぼん', 'ぽん'],
  人: ['にん'], 回: ['かい'], 日: ['にち'], 月: ['がつ'], 度: ['ど'], 番: ['ばん'], 階: ['かい'], 歳: ['さい'],
  杯: ['はい', 'ばい', 'ぱい'], 点: ['てん'], 号: ['ごう'], 線: ['せん'], 口: ['ぐち'], 名: ['めい'],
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

/** True when `s` splits into consecutive pieces, the i-th one of `segs[i]`, covering all of `s`. */
function splitsInto(s: string, segs: string[][]): boolean {
  let at = [0]
  for (const seg of segs) {
    const next: number[] = []
    for (const p of at) {
      for (const sp of seg) {
        const q = p + sp.length
        if (s.startsWith(sp, p) && !next.includes(q)) next.push(q)
      }
    }
    if (next.length === 0) return false
    at = next
  }
  return at.includes(s.length)
}

function matchNormalized(n: string, accepted: AcceptedAnswer[]): boolean {
  const forms = (a: AcceptedAnswer): string[] => [a.norm, a.readingNorm, ...(a.altNorms ?? [])]
  if (accepted.some((a) => a.norm === n || a.readingNorm === n)) return true
  const variants = counterVariants(n)
  if (
    accepted.some((a) => {
      const f = forms(a)
      return f.includes(n) || variants.some((v) => f.includes(v))
    })
  )
    return true
  const inputs = [n, ...variants]
  return accepted.some((a) => a.segs !== undefined && inputs.some((s) => splitsInto(s, a.segs!)))
}

/** Openers a learner may put before an answer (normalized); never answers themselves, so うん, はい, ええ and ありがとう are not here. */
const FILLERS = [
  'それでは', 'すみません', 'すいません', 'それじゃあ', 'それじゃ', 'あのう', 'ええと', 'えっと', 'えーと', 'うーん', 'じゃあ', 'では', 'あの', 'あっ', 'えと', 'じゃ', 'あ',
]
const MAX_FILLERS = 3
/** What follows the copula's じゃ／では in a negative: ない, ありません, なかった (and the forms of ない). */
const NEGATIVE = /^(ない|なきゃ|なかっ|なく|なけれ|ありません|ありませんでした)/

/** Every remainder after stripping one to three leading fillers, longest filler first; never empty. */
function strippedRemainders(n: string): string[] {
  const out: string[] = []
  const walk = (rest: string, depth: number): void => {
    if (depth === MAX_FILLERS) return
    for (const f of FILLERS) {
      if (rest.startsWith(f) && rest.length > f.length) {
        const r = rest.slice(f.length)
        // じゃ／では opens じゃない／ではありません: the negative is the answer, not a filler plus ない.
        if ((f === 'じゃ' || f === 'では') && NEGATIVE.test(r)) continue
        if (!out.includes(r)) out.push(r)
        walk(r, depth + 1)
      }
    }
  }
  walk(n, 0)
  return out
}

/** Exact match, then with leading fillers stripped. */
function matchWithFillers(n: string, accepted: AcceptedAnswer[]): boolean {
  if (matchNormalized(n, accepted)) return true
  return strippedRemainders(n).some((r) => matchNormalized(r, accepted))
}

/** Sentence-final particles a learner may add (normalized input). な is left out: 食べるな is a different sentence. */
const ENDINGS = ['よね', 'ね', 'よ']

/** The input without one final ね／よ／よね (and the copula だ it leaves: 大丈夫だよ → 大丈夫); each one that applies, never leaving an empty remainder. */
function withoutEnding(n: string): string[] {
  const out: string[] = []
  for (const e of ENDINGS) {
    if (!n.endsWith(e) || n.length <= e.length) continue
    const r = n.slice(0, -e.length)
    out.push(r)
    if (r.endsWith('だ') && r.length > 1) out.push(r.slice(0, -1))
  }
  return out
}

/** Spoken contractions and the full forms they stand for (normalized). A wrong expansion simply fails to match. */
const CONTRACTIONS: [string, string][] = [
  ['てる', 'ている'], ['てた', 'ていた'], ['てます', 'ています'], ['てました', 'ていました'], ['てません', 'ていません'], ['てない', 'ていない'],
  ['でる', 'でいる'], ['でた', 'でいた'], ['でます', 'でいます'], ['でました', 'でいました'], ['でません', 'でいません'], ['でない', 'でいない'],
  ['てて', 'ていて'], ['でて', 'でいて'], ['てなかった', 'ていなかった'], ['でなかった', 'でいなかった'], ['てなくて', 'ていなくて'], ['でなくて', 'でいなくて'],
  ['ちゃって', 'てしまって'], ['じゃって', 'でしまって'],
  ['といて', 'ておいて'], ['どいて', 'でおいて'], ['といた', 'ておいた'], ['どいた', 'でおいた'],
  ['ときます', 'ておきます'], ['どきます', 'でおきます'], ['ときました', 'ておきました'], ['どきました', 'でおきました'],
  ['ときません', 'ておきません'], ['どきません', 'でおきません'], ['ときましょう', 'ておきましょう'], ['どきましょう', 'でおきましょう'],
  ['とこう', 'ておこう'], ['どこう', 'でおこう'],
  ['とかな', 'ておかな'], ['どかな', 'でおかな'],
  ['なきゃ', 'なければ'], ['なけりゃ', 'なければ'], ['なくちゃ', 'なくては'],
  ['とけば', 'ておけば'], ['どけば', 'でおけば'], ['とく', 'ておく'], ['どく', 'でおく'], ['ちゃう', 'てしまう'], ['じゃう', 'でしまう'],
  ['ちゃった', 'てしまった'], ['じゃった', 'でしまった'], ['ちゃいます', 'てしまいます'], ['じゃいます', 'でしまいます'],
  ['ちゃいました', 'てしまいました'], ['じゃいました', 'でしまいました'], ['ちゃいません', 'てしまいません'], ['じゃいません', 'でしまいません'],
]

/** The ておく family the other way round (ておく → とく), for an answer written in the contracted form. */
const REVERSE_CONTRACTIONS: [string, string][] = CONTRACTIONS.filter(([from, to]) => /^[とど]/.test(from) && /^[てで]お/.test(to)).map(([from, to]) => [to, from])

/** でしょ／でしょう at the end of a sentence or before か／ね／よ, each turned into the other; the long form wins when both are there. */
const DESHO_SHORT = /でしょ(?!う)(?=か|ね|よ|$)/g
const DESHO_LONG = /でしょう(?=か|ね|よ|$)/g

/** What a final なきゃ／なくちゃ leaves unsaid. */
const DROPPED_AFTER_NAKYA = ['いけない', 'ならない', 'いけません', 'なりません']

/** The input with each contraction that occurs expanded on its own, and with all of them expanded together. */
function expandContractions(n: string): string[] {
  const out: string[] = []
  let all = n
  for (const [from, to] of CONTRACTIONS) {
    if (!n.includes(from)) continue
    const one = n.split(from).join(to)
    if (!out.includes(one)) out.push(one)
    all = all.split(from).join(to)
  }
  if (all !== n && !out.includes(all)) out.push(all)
  for (const [from, to] of REVERSE_CONTRACTIONS) {
    if (!n.includes(from)) continue
    const one = n.split(from).join(to)
    if (!out.includes(one)) out.push(one)
  }
  const long = n.replace(DESHO_SHORT, 'でしょう')
  if (long !== n && !out.includes(long)) out.push(long)
  const short = n.replace(DESHO_LONG, 'でしょ')
  if (short !== n && !out.includes(short)) out.push(short)
  // 買わなきゃ／買わなくちゃ at the end: the speaker drops いけない／ならない
  if (/(なきゃ|なけりゃ|なくちゃ)$/.test(n)) {
    const stem = n.replace(/(なきゃ|なけりゃ|なくちゃ)$/, '')
    // the stem may hold a contraction too (しとかなきゃ: しとか → しておか)
    const stems = [stem, ...expandContractions(`${stem}な`).slice(-1).map((x) => x.slice(0, -1))]
    for (const st of stems) for (const end of ['なければ', 'なくては']) for (const tail of DROPPED_AFTER_NAKYA) if (!out.includes(st + end + tail)) out.push(st + end + tail)
  }
  return out
}

const CLOCK = /(?<![\d:])([01]?\d|2[0-4]):([0-5]\d)(?![\d:])/
const MAX_CLOCKS = 3

/** 0–59 in kanji numerals (0 is 零). */
function kanjiUpTo59(n: number): string {
  const digit = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']
  const tens = Math.floor(n / 10)
  return n === 0 ? '零' : (tens > 1 ? digit[tens]! : '') + (tens ? '十' : '') + digit[n % 10]!
}

/**
 * The input with each H:MM (8:30, ８：３０) written as the time is answered: 8時半, 8時30分, 八時半, 八時三十分 (8:00 is
 * 8時). Empty when it holds no such time.
 */
function clockRewrites(input: string, depth = 0): string[] {
  const n = input.normalize('NFKC')
  const m = CLOCK.exec(n)
  if (!m || depth === MAX_CLOCKS) return []
  const hour = Number(m[1])
  const minute = Number(m[2])
  const times = [String, kanjiUpTo59].flatMap((num) => {
    const h = `${num(hour)}時`
    if (minute === 0) return [h]
    return [`${h}${num(minute)}分`, ...(minute === 30 ? [`${h}半`] : [])]
  })
  return times.flatMap((t) => {
    const one = n.slice(0, m.index) + t + n.slice(m.index + m[0].length)
    const more = clockRewrites(one, depth + 1)
    return more.length ? more : [one]
  })
}

/** `matchText` on the input as typed, then with a time typed with a colon written in 時 and 分／半. */
export function matchAnswer(input: string, accepted: AcceptedAnswer[]): boolean {
  return matchText(input, accepted) || clockRewrites(input).some((r) => matchText(r, accepted))
}

/**
 * Exact match first; when nothing matches, retry with leading fillers stripped (あ、 えっと、 じゃあ、 すみません、),
 * and with a long-vowel mark after hiragana dropped (お願いしまーす); then with one final ね／よ／よね (and a copula だ before it) dropped and
 * spoken contractions expanded (てる, とく, ちゃう), each through the same filler retry. Only ever adds acceptances.
 */
function matchText(input: string, accepted: AcceptedAnswer[]): boolean {
  const n = normalizeAnswer(input)
  if (!n) return false
  if (matchWithFillers(n, accepted)) return true
  // ー after a hiragana in the raw input (しまーす), never after katakana (ビール) or う (うーん)
  const nm = normalizeAnswer(input.normalize('NFKC').replace(/(?<=[ぁ-ゖ])(?<!う)ー+/g, '').replace(/(?<![ぁ-ゖ])はあ+い/g, 'はい'))
  const bases = nm && nm !== n ? [n, nm] : [n]
  if (nm && nm !== n && matchWithFillers(nm, accepted)) return true
  const tried = new Set(bases)
  for (const b of bases) {
    for (const e of [b, ...withoutEnding(b)]) {
      for (const c of [e, ...expandContractions(e)]) {
        if (tried.has(c)) continue
        tried.add(c)
        if (matchWithFillers(c, accepted)) return true
      }
    }
  }
  return false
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

type CounterForm = { num?: string; unit: string }
type CounterRule = { reads: string[]; forms: (n: number, hasRest: boolean) => CounterForm[] | null }

const swapTail = (s: string, from: string, to: string): string => (s.endsWith(from) ? s.slice(0, -from.length) + to : s)

/**
 * How the number ends, for counters that change sound after it. Undefined for 200, 300 ... 900 and the like: their
 * sound changes (さんびゃっぽん) are not covered, so no form is built.
 */
function ending(n: number): 'd' | 'juu' | 'hyaku' | 'thousand' | undefined {
  if (n % 100 !== 0) return n % 10 === 0 ? 'juu' : 'd'
  if (n === 100) return 'hyaku'
  return n % 1000 === 0 ? 'thousand' : undefined
}

/** The number's reading with its last unit shortened for a following k/s/p/t sound (1 いっ, 6 ろっ, 8 はっ, 10 じゅっ, 100 ひゃっ). */
function geminate(n: number, only?: number[]): string | undefined {
  const e = ending(n)
  const d = n % 10
  const base = numberToKana(n)
  if (e === 'd' && d === 1 && (!only || only.includes(1))) return swapTail(base, 'いち', 'いっ')
  if (e === 'd' && d === 6 && (!only || only.includes(6))) return swapTail(base, 'ろく', 'ろっ')
  if (e === 'd' && d === 8 && (!only || only.includes(8))) return swapTail(base, 'はち', 'はっ')
  if (e === 'juu') return swapTail(base, 'じゅう', 'じゅっ')
  if (e === 'hyaku' && !only) return swapTail(base, 'ひゃく', 'ひゃっ')
  return undefined
}

/** The number ends in ん (さん, よん, せん, まん), so ほん becomes ぼん, ふん ぷん, はい ばい. */
const endsInN = (n: number): boolean => (ending(n) === 'd' && (n % 10 === 3 || n % 10 === 4)) || ending(n) === 'thousand'

const plain = (unit: string) => (): CounterForm[] => [{ unit }]
/** A counter with a sound change: no forms when the number's ending is not covered. */
const changing = (f: (n: number) => CounterForm[]) => (n: number): CounterForm[] | null => (ending(n) ? f(n) : null)

const DAYS: Record<number, string> = {
  1: 'ついたち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか',
  10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか',
}

const COUNTER_RULES: Record<string, CounterRule> = {
  円: {
    reads: ['えん'],
    forms: (n) => (n % 10 === 4 ? [{ num: swapTail(numberToKana(n), 'よん', 'よ'), unit: 'えん' }] : [{ unit: 'えん' }]),
  },
  時: {
    reads: ['じ'],
    forms: (n) => {
      const b = numberToKana(n)
      if (n % 10 === 4) return [{ num: swapTail(b, 'よん', 'よ'), unit: 'じ' }]
      if (n % 10 === 7) return [{ unit: 'じ' }, { num: swapTail(b, 'なな', 'しち'), unit: 'じ' }]
      if (n % 10 === 9) return [{ num: swapTail(b, 'きゅう', 'く'), unit: 'じ' }]
      return [{ unit: 'じ' }]
    },
  },
  月: {
    reads: ['がつ', 'つき'],
    forms: (n) => {
      if (n < 1 || n > 12) return null
      const month = { 4: 'し', 7: 'しち', 9: 'く' }[n]
      return month ? [{ num: month, unit: 'がつ' }] : [{ unit: 'がつ' }]
    },
  },
  人: {
    reads: ['にん', 'ひと'],
    forms: (n) => {
      if (n === 1) return [{ num: 'ひとり', unit: '' }]
      if (n === 2) return [{ num: 'ふたり', unit: '' }]
      const b = numberToKana(n)
      if (n % 10 === 4) return [{ num: swapTail(b, 'よん', 'よ'), unit: 'にん' }]
      if (n % 10 === 7) return [{ unit: 'にん' }, { num: swapTail(b, 'なな', 'しち'), unit: 'にん' }]
      return [{ unit: 'にん' }]
    },
  },
  本: {
    reads: ['ほん', 'ぼん', 'ぽん'],
    forms: changing((n) => {
      const g = geminate(n)
      if (g) return [{ num: g, unit: 'ぽん' }]
      return [{ unit: n % 10 === 3 || ending(n) === 'thousand' ? 'ぼん' : 'ほん' }]
    }),
  },
  分: {
    reads: ['ふん', 'ぷん'],
    forms: changing((n) => {
      const g = geminate(n)
      if (g) return [{ num: g, unit: 'ぷん' }]
      return [{ unit: endsInN(n) ? 'ぷん' : 'ふん' }]
    }),
  },
  回: {
    reads: ['かい'],
    forms: changing((n) => {
      const g = geminate(n)
      return g ? [{ num: g, unit: 'かい' }] : [{ unit: 'かい' }]
    }),
  },
  杯: {
    reads: ['はい', 'ばい', 'ぱい'],
    forms: changing((n) => {
      const g = geminate(n)
      if (g) return [{ num: g, unit: 'ぱい' }]
      return [{ unit: n % 10 === 3 || ending(n) === 'thousand' ? 'ばい' : 'はい' }]
    }),
  },
  個: {
    reads: ['こ'],
    forms: changing((n) => {
      const g = geminate(n)
      return g ? [{ num: g, unit: 'こ' }] : [{ unit: 'こ' }]
    }),
  },
  階: {
    reads: ['かい', 'がい'],
    forms: changing((n) => {
      const g = geminate(n)
      if (g) return [{ num: g, unit: 'かい' }]
      return [{ unit: n % 10 === 3 || ending(n) === 'thousand' ? 'がい' : 'かい' }]
    }),
  },
  歳: {
    reads: ['さい'],
    forms: changing((n) => {
      const g = geminate(n, [1, 8])
      const out: CounterForm[] = g ? [{ num: g, unit: 'さい' }] : [{ unit: 'さい' }]
      if (n === 20) out.push({ num: 'はたち', unit: '' })
      return out
    }),
  },
  日: {
    reads: ['にち'],
    forms: (n, hasRest) => {
      if (hasRest || n < 1 || n > 31) return hasRest ? null : [{ unit: 'にち' }]
      const special = DAYS[n]
      if (special) return n === 1 ? [{ num: special, unit: '' }, { unit: 'にち' }] : [{ num: special, unit: '' }]
      const b = numberToKana(n)
      if (n % 10 === 7) return [{ num: swapTail(b, 'なな', 'しち'), unit: 'にち' }]
      if (n % 10 === 9) return [{ num: swapTail(b, 'きゅう', 'く'), unit: 'にち' }]
      return [{ unit: 'にち' }]
    },
  },
  枚: { reads: ['まい'], forms: plain('まい') },
  名: { reads: ['めい'], forms: plain('めい') },
  通: {
    reads: ['つう'],
    forms: changing((n) => {
      const g = geminate(n)
      return g ? [{ num: g, unit: 'つう' }] : [{ unit: 'つう' }]
    }),
  },
  番: { reads: ['ばん'], forms: plain('ばん') },
  号: { reads: ['ごう'], forms: plain('ごう') },
  線: { reads: ['せん'], forms: plain('せん') },
  度: { reads: ['ど'], forms: plain('ど') },
  点: {
    reads: ['てん'],
    // いってん, はってん, じゅってん; a number with no sound change (200) keeps てん
    forms: (n) => {
      const g = geminate(n, [1, 8])
      return [g ? { num: g, unit: 'てん' } : { unit: 'てん' }]
    },
  },
}

/** `limit`: on a run's first digit part, which counter forms the run may take (see `withDigitNumerals`). */
type FormPart = { surface: string; reading: string; pos?: string; limit?: CounterLimit }
const MAX_FORMS = 32

/** Cartesian product of per-segment spellings, joined; capped. */
function product(segs: string[][]): string[] {
  let out = ['']
  for (const seg of segs) out = out.flatMap((a) => seg.map((b) => a + b)).slice(0, MAX_FORMS)
  return out
}

/** A number fused with its counter by a `readings:` merge (2枚, 3時半): digits, one counter character, optional 半. */
const MERGED_NUMBER = /^(\d+)(\D)(半?)$/

/** True when a token surface is a number fused with its counter by a `readings:` merge (2枚 にまい). */
export const isMergedNumber = (surface: string): boolean => MERGED_NUMBER.test(surface.normalize('NFKC'))

/**
 * A `readings:` merge can fuse a number and its counter into one token (surface 2枚, reading にまい). Split it back
 * into a digit token and a counter token so the counter rule applies; the counter keeps only its own reading.
 */
function splitMergedNumber(p: FormPart): FormPart[] {
  const m = MERGED_NUMBER.exec(p.surface.normalize('NFKC'))
  const rule = m ? COUNTER_RULES[m[2]!] : undefined
  const half = m?.[3] ? 'はん' : ''
  const read = p.reading.endsWith(half) ? rule?.reads.find((r) => p.reading.slice(0, p.reading.length - half.length).endsWith(r)) : undefined
  if (!m || !rule || read === undefined) return [p]
  // only when the author's reading is one the rule itself produces for this number (2月 ふたつき stays unsplit)
  const n = m[1]!.length <= 8 && !/^0/.test(m[1]!) ? Number(m[1]) : NaN
  const forms = n >= 1 ? rule.forms(n, false) : null
  const body = p.reading.slice(0, p.reading.length - half.length)
  if (!forms?.some((f) => (f.num ?? numberToKana(n)) + f.unit === body)) return [p]
  const num = p.reading.slice(0, p.reading.length - half.length - read.length)
  return [
    { surface: m[1]!, reading: num },
    { surface: m[2]!, reading: read, ...(p.pos ? { pos: p.pos } : {}) },
    ...(half ? [{ surface: '半', reading: half }] : []),
  ]
}

const KANJI_DIGITS: Record<string, number> = { 〇: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
const KANJI_UNITS: Record<string, number> = { 十: 10, 百: 100, 千: 1000 }

/** The value of a run of kanji numerals below 100 million (二十, 四十五, 千二百, 三万五千), or undefined. */
function kanjiNumberValue(run: string): number | undefined {
  let total = 0
  let section = 0
  let digit: number | undefined
  let any = false
  for (const ch of run) {
    if (ch in KANJI_DIGITS) {
      if (digit !== undefined) return undefined // 二五 and other positional spellings are left alone
      digit = KANJI_DIGITS[ch]!
    } else if (ch in KANJI_UNITS) {
      section += (digit ?? 1) * KANJI_UNITS[ch]!
      digit = undefined
    } else if (ch === '万') {
      total += (section + (digit ?? 0) || 1) * 10000
      section = 0
      digit = undefined
    } else return undefined
    any = true
  }
  const n = total + section + (digit ?? 0)
  return any && n >= 1 && n < 1e8 ? n : undefined
}

type NumeralToken = FormPart & { posDetail?: string }

/** Which counter forms a number written in kanji may take in digits (from `withDigitNumerals`). */
export type CounterLimit =
  /** Only these readings of the number and its counter, from a `readings:` merge read as a whole word (一日 ついたち). */
  | { readings: string[] }
  /** Only forms that keep the counter: 一日 read いちにち takes 1日 (いちにち) but not ついたち. */
  | { keepCounter: true }

const KANJI_NUMERALS = /^[〇一二三四五六七八九十百千万]+$/
/** A date fused into one token by a `readings:` merge (一月一日 いちがつついたち, 十二月二十四日). */
const FUSED_KANJI_DATE = /^([〇一二三四五六七八九十百千]+)月([〇一二三四五六七八九十百千]+)日$/
/** A clock time (二時十分 にじじゅっぷん) or a duration in hours (四時間 よじかん) fused into one token by a `readings:` merge. */
const FUSED_KANJI_CLOCK = /^([〇一二三四五六七八九十百千]+)時(?:([〇一二三四五六七八九十百千]+)分|(間))$/
/** A number fused with what follows it into one token (一番, or a `readings:` merge: 二十四日, 七時半, 四十五リットル). */
const FUSED_KANJI_NUMBER = /^([〇一二三四五六七八九十百千万]+)(\D)(半?)$|^([〇一二三四五六七八九十百千万]+)([゠-ヿ]+)$/

/**
 * A `readings:` merge of 一時間 or 一月一日 leaves the numerals before it as separate tokens when the number is longer
 * (十 + 一時間 for 十一時間, 二 十 + 一時間): join the run to the fused token, so the whole number is read as one
 * clock time, duration or date.
 */
function mergeNumeralsIntoFusedTime(tokens: NumeralToken[], isNumeral: (t: NumeralToken | undefined) => boolean): NumeralToken[] {
  const out: NumeralToken[] = []
  for (let i = 0; i < tokens.length; i++) {
    let j = i
    let run = ''
    let reading = ''
    for (; isNumeral(tokens[j]); j++) {
      run += tokens[j]!.surface
      reading += tokens[j]!.reading
    }
    const next = tokens[j]
    if (j > i && next && (FUSED_KANJI_CLOCK.test(run + next.surface) || FUSED_KANJI_DATE.test(run + next.surface)) && /^[〇一二三四五六七八九十]/.test(next.surface)) {
      out.push({ ...next, surface: run + next.surface, reading: reading + next.reading })
      i = j
    } else out.push(tokens[i]!)
  }
  return out
}

/**
 * Where a kanji-numeral number starting at token `i` ends (exclusive), or `i` when it is not one to treat as a unit: a
 * run of two or more number tokens (二 十 一), or number tokens fused with what follows by a `readings:` merge (十 + 一時間).
 * Spellings of the tokens inside such a run must not be mixed (十→10 with 一→1 would read 101).
 */
export function kanjiNumberRunEnd(tokens: NumeralToken[], i: number): number {
  const isNumeral = (t: NumeralToken | undefined): boolean => t?.pos === '名詞' && t.posDetail === '数' && KANJI_NUMERALS.test(t.surface)
  let j = i
  while (isNumeral(tokens[j])) j++
  if (j === i) return i
  const next = tokens[j]
  const fused = next !== undefined && /^[〇一二三四五六七八九十]/.test(next.surface) && (FUSED_KANJI_CLOCK.test(tokens.slice(i, j).map((t) => t.surface).join('') + next.surface) || FUSED_KANJI_DATE.test(tokens.slice(i, j).map((t) => t.surface).join('') + next.surface))
  if (fused) return j + 1
  return j - i >= 2 ? j : i
}

/**
 * The number that starts at token `i`, with its counter when the next token is one (三 本, 五月五日): where it ends
 * (exclusive) and the normalized ways to type it in digits (3本, 3ぼん, さんぼん). Undefined when `withDigitNumerals`
 * converts nothing there. For `segs`, so digits combine with other spellings in one answer (5月5日は子供の日).
 */
export function digitSpellings(tokens: NumeralToken[], i: number): { end: number; forms: string[] } | undefined {
  const runEnd = kanjiNumberRunEnd(tokens, i)
  let end = runEnd > i ? runEnd : i + 1
  const next = tokens[end]
  if (next && COUNTER_RULES[next.surface[0]!]) end++
  const forms = digitAnswerForms(tokens.slice(i, end))
  return forms.length ? { end, forms } : undefined
}

/**
 * The normalized ways to type, in digits, the kanji numbers in `tokens`: as `numberForms` gives them, and with numbers
 * of 10000 and up also in the mixed digit and 万 spelling (三万円: 30000円, 3万円; 二万五千円: 2万5000円, 2万5千円).
 * Empty when nothing is converted.
 */
export function digitAnswerForms(tokens: NumeralToken[]): string[] {
  const digits = withDigitNumerals(tokens)
  if (!digits) return []
  const forms = numberForms(digits.parts)
  if (!forms.length) return []
  let out = [...new Set([normalizeAnswer(digits.raw), ...forms])]
  for (const p of digits.parts) {
    const n = /^\d+$/.test(p.surface) ? Number(p.surface) : 0
    if (n < 10000) continue
    const whole = new RegExp(`(?<!\\d)${n}(?!\\d)`, 'g')
    out = [...new Set([...out, ...out.flatMap((f) => manSpellings(n).map((m) => f.replace(whole, m)))])]
  }
  return out
}

/** 30000 → 3万; 25000 → 2万5000 and 2万5千; 25500 → 2万5500 and 2万5千500. */
function manSpellings(n: number): string[] {
  const man = `${Math.floor(n / 10000)}万`
  const rest = n % 10000
  if (rest === 0) return [man]
  const thousands = Math.floor(rest / 1000)
  return thousands ? [`${man}${rest}`, `${man}${thousands}千${rest % 1000 || ''}`] : [`${man}${rest}`]
}

/**
 * The answer with each kanji-numeral number written in digits (二十枚 → 20枚), as `numberForms` parts built from its
 * tokens: only a run of number tokens (名詞・数: 二 十, 四 十 五) or a number fused with its counter (一番, or a
 * `readings:` merge such as 二十四日 にじゅうよっか) is converted, so words that merely contain a numeral (十分
 * じゅうぶん, 精一杯, 二日酔い) stay as written. Each converted number carries a `limit` when its reading rules
 * out some counter forms: 一日 read いちにち (kuromoji) does not take ついたち, which is another word. kuromoji's
 * plain reading of a run (さんじゅうふん) is corrected by the counter rule. A fused token whose reading the counter
 * rule does not give (十分 じゅうぶん) stays as written. Undefined when nothing is converted, or when numerals run into
 * such a token.
 */
export function withDigitNumerals(input: NumeralToken[]): { raw: string; parts: FormPart[] } | undefined {
  const isNumeral = (t: NumeralToken | undefined): boolean => t?.pos === '名詞' && t.posDetail === '数' && KANJI_NUMERALS.test(t.surface)
  const tokens = mergeNumeralsIntoFusedTime(input, isNumeral)
  const parts: FormPart[] = []
  let converted = false
  for (let i = 0; i < tokens.length; i++) {
    let run = ''
    let j = i
    for (; isNumeral(tokens[j]); j++) run += tokens[j]!.surface
    const date = run === '' && tokens[i] ? FUSED_KANJI_DATE.exec(tokens[i]!.surface) : null
    if (date) {
      const month = kanjiNumberValue(date[1]!)
      const day = kanjiNumberValue(date[2]!)
      const reading = tokens[i]!.reading
      const monthRule = COUNTER_RULES['月']!
      const dayRule = COUNTER_RULES['日']!
      const monthForms = month === undefined ? [] : counterForms(monthRule, month, false).filter((f) => reading.startsWith(f.reading))
      const dayForms = day === undefined || month === undefined ? [] : counterForms(dayRule, day, false).filter((f) => reading.endsWith(f.reading))
      // only a reading the counter rules give (一月一日 いちがつついたち, 一日 as ついたち or いちにち); anything else stays as written
      if (month !== undefined && day !== undefined && monthForms.length && dayForms.some((f) => reading === monthForms[0]!.reading + f.reading)) {
        const dayLimit: CounterLimit = dayForms.some((f) => f.unit === '') ? { readings: dayForms.map((f) => f.reading) } : { keepCounter: true }
        parts.push(
          { surface: String(month), reading: '', limit: { keepCounter: true } },
          { surface: '月', reading: monthRule.reads[0]!, ...(tokens[i]!.pos ? { pos: tokens[i]!.pos } : {}) },
          { surface: String(day), reading: '', limit: dayLimit },
          { surface: '日', reading: dayRule.reads[0]!, ...(tokens[i]!.pos ? { pos: tokens[i]!.pos } : {}) },
        )
        converted = true
        continue
      }
    }
    const clock = run === '' && tokens[i] ? FUSED_KANJI_CLOCK.exec(tokens[i]!.surface) : null
    if (clock) {
      const hour = kanjiNumberValue(clock[1]!)
      const minute = clock[2] === undefined ? undefined : kanjiNumberValue(clock[2])
      const reading = tokens[i]!.reading
      const hourRule = COUNTER_RULES['時']!
      const minRule = COUNTER_RULES['分']!
      const pos = tokens[i]!.pos ? { pos: tokens[i]!.pos } : {}
      const hourForms = hour === undefined ? [] : counterForms(hourRule, hour, false).filter((f) => reading.startsWith(f.reading))
      // 二時十分: the hour's and the minute's own readings; 四時間: the hour's reading and かん
      const rest = hourForms[0] ? reading.slice(hourForms[0].reading.length) : ''
      if (hourForms.length && clock[3] && rest === 'かん') {
        parts.push({ surface: String(hour), reading: '', limit: { keepCounter: true } }, { surface: '時', reading: hourRule.reads[0]!, ...pos }, { surface: '間', reading: 'かん' })
        converted = true
        continue
      }
      const minForms = minute === undefined ? [] : counterForms(minRule, minute, false).filter((f) => f.reading === rest)
      if (hourForms.length && minForms.length) {
        parts.push(
          { surface: String(hour), reading: '', limit: { keepCounter: true } },
          { surface: '時', reading: hourRule.reads[0]!, ...pos },
          { surface: String(minute), reading: '', limit: { keepCounter: true } },
          { surface: '分', reading: minRule.reads[0]!, ...pos },
        )
        converted = true
        continue
      }
    }
    // a number fused with its counter, maybe after more numerals (十 + 九時 くじ, with 九時 merged by readings:)
    const fusedTok = tokens[j]
    const fused = fusedTok ? FUSED_KANJI_NUMBER.exec(fusedTok.surface) : null
    if (fusedTok && fused) {
      const n = kanjiNumberValue(run + (fused[1] ?? fused[4]!))
      const counter = fused[2]
      if (n !== undefined && counter === undefined) {
        // a number and a katakana unit (四十五リットル よんじゅうごりっとる)
        const unit = toHiragana(fused[5]!, { convertLongVowelMark: false })
        if (!fusedTok.reading.endsWith(unit)) {
          if (run) return undefined
          parts.push(fusedTok)
          continue
        }
        parts.push({ surface: String(n), reading: numberToKana(n) }, { surface: fused[5]!, reading: unit, ...(fusedTok.pos ? { pos: fusedTok.pos } : {}) })
        converted = true
        i = j
        continue
      }
      const rule = counter ? COUNTER_RULES[counter] : undefined
      const half = fused[3] ? 'はん' : ''
      if (n !== undefined && rule && fusedTok.reading.endsWith(half)) {
        const body = fusedTok.reading.slice(0, fusedTok.reading.length - half.length)
        const forms = counterForms(rule, n, false).filter((f) => (run ? f.reading.endsWith(body) : f.reading === body))
        // not a reading the rule gives: another word (十分 じゅうぶん, not じゅっぷん) stays as written
        if (forms.length === 0) {
          if (run) return undefined
          parts.push(fusedTok)
          continue
        }
        // a whole-word reading (ついたち, ひとり) allows only itself; a counter reading allows every counter form
        const limit: CounterLimit = forms.some((f) => f.unit === '') ? { readings: forms.map((f) => f.reading) } : { keepCounter: true }
        parts.push({ surface: String(n), reading: '', limit }, { surface: counter!, reading: rule.reads[0]!, ...(fusedTok.pos ? { pos: fusedTok.pos } : {}) })
        if (half) parts.push({ surface: '半', reading: half })
        converted = true
        i = j
        continue
      }
    }
    // 万 or 千 after digits (3万, 2万5千) is part of that number: converting it alone would read 3万 as 310000
    const afterDigits = /^\d+$/.test(tokens[i - 1]?.surface.normalize('NFKC') ?? '')
    const n = run && !afterDigits ? kanjiNumberValue(run) : undefined
    if (n === undefined) {
      for (let k = i; k < Math.max(j, i + 1); k++) parts.push(tokens[k]!)
      i = Math.max(j, i + 1) - 1
      continue
    }
    const next = tokens[j]
    const rule = next ? COUNTER_RULES[next.surface[0]!] : undefined
    const prefix = rule?.reads.find((r) => next!.reading.startsWith(r))
    // kuromoji reads a run digit by digit (三百 さんひゃく), so only the counter's reading tells which word it is
    const plain = rule && prefix !== undefined && counterForms(rule, n, next!.surface.length > 1).some((f) => f.reading === numberToKana(n) + prefix)
    parts.push({ surface: String(n), reading: '', ...(plain ? { limit: { keepCounter: true } as const } : {}) })
    converted = true
    i = j - 1
  }
  return converted ? { raw: parts.map((p) => p.surface).join(''), parts } : undefined
}

/** The forms the counter rule gives for the number and its counter, with their readings (1日 ついたち, いちにち). */
function counterForms(rule: CounterRule, n: number, hasRest: boolean): (CounterForm & { reading: string })[] {
  return (rule.forms(n, hasRest) ?? []).map((f) => ({ ...f, reading: (f.num ?? numberToKana(n)) + f.unit }))
}

/**
 * Build-time alternates for an answer, from its token surface/reading pairs: the reading with each run of digits kept
 * (430えん) and with each run spelled out in kana (よんひゃくさんじゅうえん). kuromoji reads a counter the same
 * after every number (3本 さんほん), so a counter's reading is built from a per-counter rule table instead (3本 さんぼん,
 * 4時 よじ, 1日 ついたち, 20歳 はたち). The whole answer gets no alternates when a number is followed by something
 * the table does not cover, rather than risk a wrong reading. Forms equal to nothing new are dropped by the caller.
 * A run's `limit` (from `withDigitNumerals`) keeps only some of its counter forms.
 */
export function numberForms(tokens: FormPart[]): string[] {
  const parts = tokens.flatMap(splitMergedNumber)
  const kept: string[][] = []
  const spoken: string[][] = []
  let keptOk = true
  let hasDigits = false
  const digitsAt = (i: number): boolean => /^\d+$/.test(parts[i]?.surface.normalize('NFKC') ?? '')
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]!
    if (!digitsAt(i)) {
      kept.push([p.reading])
      spoken.push([p.reading])
      continue
    }
    hasDigits = true
    const before = parts[i - 1]
    const limit = parts[i]!.limit
    let run = ''
    while (i < parts.length && digitsAt(i)) run += parts[i++]!.surface.normalize('NFKC')
    const next = parts[i]
    // 1.5 or 10:30: not a plain number, so no alternates
    if ([before, next].some((q) => /^[.,:/]+$/.test(q?.surface.normalize('NFKC') ?? ''))) return []
    const valid = !/^0\d/.test(run) && run.length <= 8
    const n = valid ? Number(run) : NaN
    const c = next?.surface[0]
    const rule = c ? COUNTER_RULES[c] : undefined
    if (rule) {
      const prefix = rule.reads.find((r) => next!.reading.startsWith(r))
      const rest = prefix === undefined ? undefined : next!.reading.slice(prefix.length)
      const all = valid && n >= 1 && rest !== undefined ? rule.forms(n, next!.surface.length > 1) : null
      const forms = !limit ? all : all?.filter((f) => ('keepCounter' in limit ? f.unit !== '' : limit.readings.includes((f.num ?? numberToKana(n)) + f.unit)))
      if (!forms?.length || rest === undefined) return []
      spoken.push(forms.map((f) => (f.num ?? numberToKana(n)) + f.unit + rest))
      // digits with the counter in kana, also when the number changes sound (6こ for ろっこ, 1ぽん); not ひとり (no unit)
      const keptForms = forms.filter((f) => f.unit !== '').map((f) => run + f.unit + rest)
      if (keptForms.length) kept.push(keptForms)
      else keptOk = false
      i++ // the counter token is consumed
    } else {
      if (c && /[\u4e00-\u9fff]/.test(c)) return []
      if (c && /[぀-ゟ]/.test(c) && next?.pos !== '助詞' && next?.surface !== 'です') return []
      spoken.push([valid ? numberToKana(n) : run])
      kept.push([run])
    }
    i-- // the loop increment steps over the token after the run
  }
  if (!hasDigits) return []
  return [...product(spoken), ...(keptOk ? product(kept) : [])].map(normalizeAnswer)
}
