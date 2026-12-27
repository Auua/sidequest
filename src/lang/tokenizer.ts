// Node-only: loads the kuromoji dictionary from disk.
import kuromoji from 'kuromoji'
import type { Tokenizer, IpadicFeatures } from 'kuromoji'
import type { Token } from '../content/compiled'
import { hira } from './dict'
import { splitRuby } from './ruby'

const LATIN_WORD = /^[A-Za-z]+$/
const NON_CONTENT = new Set(['助詞', '助動詞', '記号'])

let cached: Promise<Tokenizer<IpadicFeatures>> | undefined

export function getTokenizer(): Promise<Tokenizer<IpadicFeatures>> {
  cached ??= new Promise((resolve, reject) => {
    kuromoji.builder({ dicPath: 'node_modules/kuromoji/dict' }).build((err, tk) => {
      if (err) reject(err)
      else resolve(tk)
    })
  })
  return cached
}

function makeToken(surface: string, reading: string, base: string, pos: string, posDetail: string): Token {
  return {
    surface, reading, base, pos, posDetail,
    content: !NON_CONTENT.has(pos),
    ruby: splitRuby(surface, reading),
  }
}

/** Kana words kuromoji splits into verb fragments (おせち → おせ＋ち); merged into one noun before `readings:` overrides apply. */
const KANA_NOUNS = ['おせち']
const TAIL_PARTICLES = new Set(['の', 'は', 'が', 'を', 'に', 'も', 'と', 'や', 'で'])

function mergeKanaNouns(toks: Token[]): Token[] {
  const out: Token[] = []
  for (let i = 0; i < toks.length; ) {
    let hit: { word: string; j: number; rest: string } | undefined
    let surface = ''
    for (let j = i + 1; j <= toks.length && surface.length < 8; j++) {
      surface += toks[j - 1]!.surface
      if (KANA_NOUNS.includes(surface)) hit = { word: surface, j, rest: '' }
      // kuromoji can glue a particle onto the noun's tail (おせ＋ちの): split it off again
      for (const w of KANA_NOUNS) {
        const rest = surface.slice(w.length)
        if (!hit && surface.startsWith(w) && TAIL_PARTICLES.has(rest)) hit = { word: w, j, rest }
      }
    }
    if (hit && (hit.j - i > 1 || hit.rest)) {
      out.push(makeToken(hit.word, hit.word, hit.word, '名詞', '一般'))
      if (hit.rest) out.push(makeToken(hit.rest, hit.rest, hit.rest, '助詞', hit.rest === 'の' ? '連体化' : '格助詞'))
      i = hit.j
    } else out.push(toks[i++]!)
  }
  return out
}

/**
 * kuromoji reads kana 〜ていただけませんか as 〜て＋い(いる)＋た＋だけ＋ませ…; after て／で, い＋た＋だけ followed by the
 * polite ます／ませ is the potential verb いただける (as 頂ける tokenizes), so merge it. (〜ていただけです stays split.)
 */
function mergeItadake(toks: Token[]): Token[] {
  const out: Token[] = []
  for (let i = 0; i < toks.length; i++) {
    const [a, b, c, d] = [toks[i], toks[i + 1], toks[i + 2], toks[i + 3]]
    const prev = out[out.length - 1]
    if (a?.surface === 'い' && a.pos === '動詞' && b?.surface === 'た' && c?.surface === 'だけ' && d?.pos === '助動詞' && (d.base === 'ます')
      && (prev?.surface === 'て' || prev?.surface === 'で')) {
      out.push(makeToken('いただけ', 'いただけ', 'いただける', '動詞', '自立'))
      i += 2
    } else out.push(a!)
  }
  return out
}

const DIGITS = /^[0-9０-９]+$/

/** After these last digits 分 is ぷん (10分 じゅっぷん), after the others ふん. */
const endsInPun = (digits: string): boolean => '013468'.includes(digits.normalize('NFKC').slice(-1))

/** kuromoji reads 分 and 分間 after digits as ふん whatever the number (10分で着く); give them ぷん by the last digit. */
function readMinutesAfterDigits(toks: Token[]): Token[] {
  return toks.map((tk, i) => {
    const prev = toks[i - 1]?.surface ?? ''
    if ((tk.surface !== '分' && tk.surface !== '分間') || !tk.reading.startsWith('ふん') || !DIGITS.test(prev) || !endsInPun(prev)) return tk
    return makeToken(tk.surface, `ぷん${tk.reading.slice(2)}`, tk.base, tk.pos, tk.posDetail)
  })
}

/** The last kanji of a number before 分 (何 too) after which it is ぷん. */
const PUN_KANJI = new Set(['一', '三', '四', '六', '八', '十', '百', '千', '万', '何'])

/** Numbers whose own reading shortens before ぷん (一分 いっぷん, 十分 じゅっぷん). */
const BEFORE_PUN: Record<string, string> = { 一: 'いっ', 六: 'ろっ', 八: 'はっ', 十: 'じゅっ', 百: 'ひゃっ' }

/**
 * kuromoji reads 分の as one word, ぶんの (三分の一), also after digits (10分の休憩), a kanji number (三分の休憩) and in a
 * clock time (八時十分の電車): the minute then reads ぶん and a `readings:` key 八時十分 matches no run of tokens. With no
 * numeral following (a fraction has one), split it into the counter 分 and の after digits or a number. After digits 分
 * reads ぷん or ふん by the last digit. So does it after a kanji number with no hour, and the number takes its minute
 * reading (三分の さんぷんの, 一分の いっぷんの); a clock time keeps ふん (its whole time is pinned with `readings:`).
 * A lone 十分の is left to readTenMinutes, which knows 十分の睡眠.
 */
function splitMinuteNo(toks: Token[]): Token[] {
  const out: Token[] = []
  for (let i = 0; i < toks.length; i++) {
    const tk = toks[i]!
    const num = toks[i - 1]
    const prev = num?.surface ?? ''
    if (tk.surface !== '分の' || toks[i + 1]?.posDetail === '数') {
      out.push(tk)
      continue
    }
    let reading = 'ふん'
    if (DIGITS.test(prev)) {
      if (endsInPun(prev)) reading = 'ぷん'
    } else if (num?.posDetail === '数') {
      let j = i - 1
      while (toks[j]?.posDetail === '数') j--
      const hour = toks[j]?.surface
      if (hour !== '時' && hour !== '時間') {
        if (prev === '十' && toks[i - 2]?.posDetail !== '数') {
          out.push(tk)
          continue
        }
        if (PUN_KANJI.has(prev.slice(-1))) reading = 'ぷん'
        const short = BEFORE_PUN[prev]
        if (short) out[out.length - 1] = makeToken(prev, short, num.base, num.pos, num.posDetail)
      }
    } else {
      out.push(tk)
      continue
    }
    out.push(makeToken('分', reading, '分', '名詞', '接尾'), makeToken('の', 'の', 'の', '助詞', '連体化'))
  }
  return out
}

/** kuromoji reads 九分 as one word, くぶ (九分通り, nine tenths); before の with no numeral after it, it is nine minutes. */
function readNineMinutes(toks: Token[]): Token[] {
  return toks.flatMap((tk, i) =>
    tk.surface === '九分' && toks[i + 1]?.surface === 'の' && toks[i + 2]?.posDetail !== '数'
      ? [makeToken('九', 'きゅう', '九', '名詞', '数'), makeToken('分', 'ふん', '分', '名詞', '接尾')]
      : [tk])
}

/** Nouns after 十分の that mean "enough" (十分の睡眠), so 十分 keeps じゅうぶん. */
const SUFFICIENT_NOUNS = new Set(['理由', '睡眠', '準備', '注意', '配慮', '栄養', 'よう'])

/**
 * kuromoji reads 十分の as じゅうぶん (one word) or as the fraction 十＋分の (十分の時間). With no number or hour before it
 * and no numeral after の it is ten minutes (十分の休憩 じゅっぷん): 十 and the counter 分, as 八時十分 tokenizes.
 */
function readTenMinutes(toks: Token[]): Token[] {
  const out: Token[] = []
  for (let i = 0; i < toks.length; i++) {
    const tk = toks[i]!
    const oneWord = tk.surface === '十分' && toks[i + 1]?.surface === 'の'
    const split = tk.surface === '十' && toks[i + 1]?.surface === '分の'
    const after = toks[i + 2]
    const before = toks[i - 1]
    if ((!oneWord && !split) || before?.posDetail === '数' || before?.surface === '時' || before?.surface === '時間'
      || after?.posDetail === '数' || SUFFICIENT_NOUNS.has(after?.surface ?? '')) {
      out.push(tk)
      continue
    }
    out.push(makeToken('十', 'じゅっ', '十', '名詞', '数'), makeToken('分', 'ぷん', '分', '名詞', '接尾'))
    if (split) {
      out.push(makeToken('の', 'の', 'の', '助詞', '連体化'))
      i++
    }
  }
  return out
}

/** kuromoji reads 脅かす as the literary おびやかす (to threaten); in everyday speech it is おどかす (to startle). */
const everydayReading = (base: string, reading: string): string =>
  base === '脅かす' && reading.startsWith('おびやか') ? `おどか${reading.slice('おびやか'.length)}` : reading

/**
 * Before ください kuromoji reads 個入り as 個＋the verb 入る (はいり), so an answer 六個入りください would take
 * ろっこはいりください and not ろっこいりください; after 個, 入り is the suffix いり.
 */
function readKoIri(toks: Token[]): Token[] {
  return toks.map((tk, i) =>
    tk.surface === '入り' && tk.reading === 'はいり' && toks[i - 1]?.surface === '個' ? makeToken('入り', 'いり', '入り', '名詞', '接尾') : tk)
}

export function tokenize(t: Tokenizer<IpadicFeatures>, text: string, overrides: Record<string, string | { reading: string; pos?: string }> = {}): Token[] {
  const toks = readKoIri(readNineMinutes(readTenMinutes(splitMinuteNo(readMinutesAfterDigits(mergeItadake(mergeKanaNouns(t.tokenize(text).map((k) => {
    // an English word has no kana reading: hira would turn its letters into nonsense (rainy → らいんy)
    const r = LATIN_WORD.test(k.surface_form) ? k.surface_form : hira(k.reading && k.reading !== '*' ? k.reading : k.surface_form)
    const base = k.basic_form && k.basic_form !== '*' ? k.basic_form : k.surface_form
    return makeToken(k.surface_form, everydayReading(base, r), base, k.pos, k.pos_detail_1)
  }))))))))
  const keys = Object.keys(overrides)
  if (keys.length === 0) return toks
  const maxLen = Math.max(...keys.map((k) => k.length))
  const out: Token[] = []
  for (let i = 0; i < toks.length; ) {
    // greedy: prefer the longest run of tokens matching an override key (runs longer than every key cannot match)
    const first = toks[i]!
    let best: { j: number; surface: string; reading: string } | undefined
    let surface = ''
    for (let j = i + 1; j <= toks.length; j++) {
      surface += toks[j - 1]!.surface
      if (surface.length > maxLen) break
      const o = overrides[surface]
      if (o !== undefined && (typeof o === 'string' || o.pos === undefined || o.pos === first.pos)) {
        best = { j, surface, reading: typeof o === 'string' ? o : o.reading }
      }
    }
    if (!best) {
      out.push(toks[i++]!)
      continue
    }
    out.push(best.j - i === 1
      ? makeToken(best.surface, best.reading, first.base, first.pos, first.posDetail)
      : makeToken(best.surface, best.reading, best.surface, first.pos, first.posDetail))
    i = best.j
  }
  return out
}
