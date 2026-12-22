// Build-time only (node). Do not import from browser code.
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { toHiragana } from 'wanakana'
import type { DictEntry, KanjiInfo } from '../content/compiled'

export type JmdictWord = {
  id: string
  /** `tags` carries form tags such as `iK` (irregular), `oK` (out-dated), `rK` (rare), `sK` (search-only). */
  kanji: { text: string; common?: boolean; tags?: string[] }[]
  /** `appliesToKanji`: the kanji forms this reading belongs to (`*`: all). */
  kana: { text: string; common?: boolean; tags?: string[]; appliesToKanji?: string[] }[]
  /** `misc` carries JMdict tags such as `uk` (usually written in kana). */
  sense: { partOfSpeech: string[]; misc?: string[]; gloss: { text: string }[] }[]
}
export type JmdictJson = { words: JmdictWord[] }

export type KanjidicChar = {
  literal: string
  misc?: { jlptLevel?: number }
  readingMeaning?: {
    groups: {
      readings: { type: string; value: string }[]
      meanings: { lang: string; value: string }[]
    }[]
  }
}
export type KanjidicJson = { characters: KanjidicChar[] }

export type DictIndex = {
  byText: Map<string, JmdictWord[]>
  byId: Map<string, JmdictWord>
  kanji: Map<string, KanjiInfo>
}

const hiraMemo = new Map<string, string>()
/** Katakana → hiragana, keeping ー. Memoized: the content build converts the same short strings many times. */
export function hira(s: string): string {
  let out = hiraMemo.get(s)
  if (out === undefined) {
    out = toHiragana(s, { convertLongVowelMark: false })
    hiraMemo.set(s, out)
  }
  return out
}

function kanjiRecord(c: KanjidicChar): KanjiInfo {
  const groups = c.readingMeaning?.groups ?? []
  const info: KanjiInfo = {
    literal: c.literal,
    meanings: groups.flatMap((g) => g.meanings.filter((m) => m.lang === 'en').map((m) => m.value)),
    on: groups.flatMap((g) => g.readings.filter((r) => r.type === 'ja_on').map((r) => r.value)),
    kun: groups.flatMap((g) => g.readings.filter((r) => r.type === 'ja_kun').map((r) => r.value)),
  }
  const jlpt = c.misc?.jlptLevel
  if (jlpt !== undefined) info.jlpt = jlpt
  return info
}

export function buildDictIndex(jmdict: JmdictJson, kanjidic: KanjidicJson): DictIndex {
  const byText = new Map<string, JmdictWord[]>()
  const add = (text: string, w: JmdictWord): void => {
    const list = byText.get(text)
    if (!list) byText.set(text, [w])
    else if (!list.includes(w)) list.push(w)
  }
  for (const w of jmdict.words) {
    for (const k of w.kanji) add(k.text, w)
    for (const k of w.kana) add(k.text, w)
  }
  const kanji = new Map<string, KanjiInfo>()
  for (const c of kanjidic.characters) kanji.set(c.literal, kanjiRecord(c))
  return { byText, byId: new Map(jmdict.words.map((w) => [w.id, w])), kanji }
}

export type LookupOptions = {
  /** Only consider candidates this returns true for. */
  filter?: (w: JmdictWord) => boolean
  /** kuromoji part of speech (and detail) of the token, used to rank kana-only homophones. */
  pos?: string
  posDetail?: string
}

/** True when some sense of `w` has a part of speech starting with `pos` (e.g. 'pref'). */
export const hasPos = (w: JmdictWord, pos: string): boolean => w.sense.some((s) => s.partOfSpeech.some((p) => p === pos || p.startsWith(`${pos}-`)))

const KANJI = /[㐀-䶿一-鿿豈-﫿々]/

/**
 * The reading of a token's dictionary form, rebuilt from the conjugated token: 空い（あい）→ 空く → あく.
 * Strips the surface's kana ending from the reading and adds the base's. Undefined when that does not work
 * (the base's ending is not kana, or the reading does not end in the surface's ending).
 */
export function lemmaReading(surface: string, reading: string, base: string): string | undefined {
  if (surface === base) return hira(reading)
  let i = 0
  while (i < surface.length && i < base.length && surface[i] === base[i]) i++
  const surfTail = hira(surface.slice(i))
  const baseTail = base.slice(i)
  const r = hira(reading)
  if (KANJI.test(surfTail) || KANJI.test(baseTail) || !r.endsWith(surfTail)) return undefined
  return r.slice(0, r.length - surfTail.length) + hira(baseTail)
}

const isCommon = (w: JmdictWord): boolean => w.kanji.some((k) => k.common) || w.kana.some((k) => k.common)
/** Some sense is tagged `uk` (usually written in kana). */
const usuallyKana = (w: JmdictWord): boolean => w.sense.some((s) => s.misc?.includes('uk'))

/** JMdict part-of-speech test for a kuromoji part of speech (undefined: no opinion). */
function jmdictPos(pos: string | undefined, detail: string | undefined, base: string): ((p: string) => boolean) | undefined {
  switch (pos) {
    case '動詞':
      // 非自立: the helper verbs of 〜ている, 〜ておく, 〜てみる (JMdict tags those senses aux-v).
      if (detail === '非自立') return (p) => p === 'aux-v'
      return (p) => (p.startsWith('v') && !p.startsWith('vs')) || p === 'vs-i' || p === 'vs-s'
    case '形容詞':
      return (p) => p.startsWith('adj-i')
    case '副詞':
      return (p) => p.startsWith('adv')
    case '感動詞':
    case 'フィラー':
      return (p) => p === 'int'
    case '連体詞':
      return (p) => p === 'adj-pn'
    case '接続詞':
      return (p) => p === 'conj'
    case '名詞':
      if (detail === '数') return (p) => p === 'num'
      if (detail === '接尾') return (p) => p === 'suf' || p === 'aux'
      if (detail === '形容動詞語幹') return (p) => p === 'adj-na'
      if (detail === '副詞可能') return (p) => p.startsWith('adv')
      // 特殊: そう (hearsay); 非自立: こと, もの, とき, よう, and the nominalizer の (JMdict lists it as a particle).
      if (detail === '特殊') return (p) => p.startsWith('suf') || p.startsWith('aux') || p === 'exp'
      if (detail === '非自立' && base === 'の') return (p) => p === 'prt'
      return (p) => p === 'n' || p === 'pn' || p === 'adj-no'
    default:
      return undefined
  }
}

/** Picks the entry for a dictionary form and its reading (`lemmaReading`, not the conjugated reading). */
function pick(cands: JmdictWord[], base: string, reading: string, opts: LookupOptions): JmdictWord | undefined {
  if (!KANJI.test(base)) {
    // Kana-only base: every homophone matches the reading. Rank by part of speech, then common, then usually-kana (かご → 籠, not 加護; よそう (verb) → 装う, not 予想; びん → 瓶, not 鬢).
    const b = hira(base)
    const same = cands.filter((c) => c.kana.some((k) => hira(k.text) === b))
    const pool = same.length > 0 ? same : cands
    const posOk = jmdictPos(opts.pos, opts.posDetail, base)
    const score = (w: JmdictWord): number =>
      (posOk && w.sense.some((s) => s.partOfSpeech.some(posOk)) ? 4 : 0) +
      (isCommon(w) ? 2 : 0) +
      (usuallyKana(w) ? 1 : 0)
    return pool.reduce<JmdictWord | undefined>((best, w) => (best === undefined || score(w) > score(best) ? w : best), undefined)
  }
  const r = hira(reading)
  return cands.find((c) => c.kana.some((k) => hira(k.text) === r)) ?? cands.find(isCommon) ?? cands[0]
}

function toEntry(ix: DictIndex, w: JmdictWord): DictEntry {
  const kanjiInfo: KanjiInfo[] = []
  for (const ch of w.kanji[0]?.text ?? '') {
    const k = ix.kanji.get(ch)
    if (k) kanjiInfo.push(k)
  }
  return {
    id: w.id,
    kanji: w.kanji.map((k) => k.text),
    kana: w.kana.map((k) => k.text),
    senses: w.sense.map((s) => ({ pos: s.partOfSpeech, gloss: s.gloss.map((g) => g.text) })),
    kanjiInfo,
  }
}

/** Looks up a dictionary form (`base`) with the reading of that form. */
export function lookup(ix: DictIndex, base: string, reading: string, opts: LookupOptions = {}): DictEntry | undefined {
  const all = ix.byText.get(base)
  const cands = opts.filter ? all?.filter(opts.filter) : all
  if (!cands || cands.length === 0) return undefined
  const w = pick(cands, base, reading, opts)
  return w ? toEntry(ix, w) : undefined
}

/** Kanji form tags for spellings a learner should not be credited with: irregular, out-dated, rare, search-only, irregular okurigana. */
const ODD_KANJI = new Set(['iK', 'oK', 'rK', 'sK', 'io'])
const ODD_KANA = new Set(['ik', 'ok', 'rk', 'sk'])

/**
 * Kana-only JMdict entries whose word is also written with kanji filed under another entry: いい (2820690) is 良い,
 * whose own entry lists only the readings よい／えい. `kanjiSpellings` uses these as the entry's kanji forms.
 */
const KANA_ENTRY_KANJI: Readonly<Record<string, readonly string[]>> = { '2820690': ['良い'] }

/** True when `kanjiSpellings` has kanji forms for entry `id` that JMdict files under another entry (いい → 良い). */
export const hasBorrowedKanji = (id: string): boolean => Object.hasOwn(KANA_ENTRY_KANJI, id)

/**
 * Kana function nouns (名詞・非自立) and the entry they stand for: the ほう of 〜たほうがいい and 駅のほう is 方
 * (the plain lookup would rank 報 first among the common ほう nouns). `senseBeforeGa` (counted from 1): the sense
 * meant when が follows (〜たほうがいい, こっちのほうが: one side of a comparison).
 */
export const FUNCTION_NOUNS: Readonly<Record<string, { id: string; senseBeforeGa?: number }>> = { ほう: { id: '1516930', senseBeforeGa: 5 } }

/**
 * Kana verbs whose popup entry is fixed when there is no `senses:` pin: kana いう is 言う (the homophone ranking would
 * pick 結う "to do up (hair)", whose kana also lists いう).
 */
export const KANA_VERB_ENTRIES: Readonly<Record<string, string>> = { いう: '1587040' }

/**
 * Entries a kana token should never link to in this game: homophone picks that were wrong in earlier quests. The
 * `popup-suspect` validator warning fires when a kana-only token links to one (a pin with `senses:` or a `readings:`
 * fix removes the hit). `sense` (counted from 1): only that sense is suspect; absent means the whole entry.
 */
export const SUSPECT_ENTRIES: Readonly<Record<string, { sense?: number; reason: string }>> = {
  '1234050': { reason: 'to compete; the せる of 食べさせる／行かせる is the causative' },
  '1612920': { reason: 'to run over; the ひく of 風邪をひく is 引く sense 6' },
  '1254600': { reason: 'to do up hair; the いう of ということ／〜といい is 言う' },
  '1588760': { reason: 'to get; the え of ええ／〜え is not 得る' },
  '1454500': { reason: 'to be able to; not meant for kana うる' },
  '1049630': { sense: 1, reason: 'コーン sense 1 is the ice-cream cone; corn is another entry' },
}

/**
 * Other standard spellings of one (possibly inflected) token: each kanji form of entry `id` that belongs to the
 * token's dictionary-form reading `lemma`, rewritten for the inflection. The kana ending the form shares with the
 * reading is cut off (分かる／わかる → 分 + わ), and the rest of the token's `reading` after that stem reading is kept
 * (わかり → 分かり). Empty when `lemma` is not one of the entry's readings. Irregular, out-dated, rare and search-only
 * forms are skipped, and so is an uncommon form that is the common spelling of another word (うまい: not 甘い).
 */
export function kanjiSpellings(ix: DictIndex, id: string, reading: string, lemma: string): string[] {
  const w = ix.byId.get(id)
  if (!w) return []
  const lr = hira(lemma)
  const r = hira(reading)
  const kana = w.kana.filter((k) => hira(k.text) === lr && !k.tags?.some((t) => ODD_KANA.has(t)))
  if (kana.length === 0) return []
  const applies = new Set(kana.flatMap((k) => k.appliesToKanji ?? ['*']))
  const out: string[] = []
  // borrowed forms (いい → 良い) are another entry's spelling on purpose: mark them common so the homograph check passes
  const forms: JmdictWord['kanji'] = w.kanji.length > 0 ? w.kanji : (KANA_ENTRY_KANJI[id] ?? []).map((text) => ({ text, common: true }))
  for (const k of forms) {
    if (k.tags?.some((t) => ODD_KANJI.has(t))) continue
    if (!applies.has('*') && !applies.has(k.text)) continue
    if (!k.common && isOtherWordsSpelling(ix, w, k.text, lr)) continue
    const hk = hira(k.text)
    let i = 0
    while (i < hk.length && i < lr.length && hk[hk.length - 1 - i] === lr[lr.length - 1 - i]) i++
    const stem = k.text.slice(0, k.text.length - i)
    const stemReading = lr.slice(0, lr.length - i)
    if (stem && r.startsWith(stemReading)) out.push(stem + r.slice(stemReading.length))
    // カ変: 来 is read く, き or こ (きます 来ます, こない 来ない).
    else if (stem === '来' && w.id === KURU_ID) {
      const kuru = ['く', 'き', 'こ'].find((x) => r.startsWith(x))
      if (kuru) out.push(stem + r.slice(kuru.length))
    }
  }
  return out
}

const KURU_ID = '1547720'

/**
 * True when `text` is the common kanji spelling of another common word read differently: an uncommon form of うまい
 * (甘い) is the everyday あまい, one of におい (臭い) is くさい, so typing it means that other word.
 */
function isOtherWordsSpelling(ix: DictIndex, w: JmdictWord, text: string, lemma: string): boolean {
  return (ix.byText.get(text) ?? []).some(
    (o) => o !== w && isCommon(o) && o.kanji.some((k) => k.text === text && k.common) && !o.kana.some((k) => hira(k.text) === lemma),
  )
}

/**
 * Everyday verbs whose kana dictionary form almost always means one word, so a kana-written answer can take its
 * kanji spelling even though JMdict has common homophones (みる 見る, not 看る or 診る; かう 買う, not 飼う). Left out
 * because two meanings are both everyday: かえる (帰る/変える), きく (聞く/効く), はなす (話す/離す), かく (書く/描く), あう (会う/合う), すむ (住む/済む),
 * しめる (閉める/締める), つける (付ける/点ける), たつ (立つ/経つ), おくる (送る/贈る), とる.
 */
export const EVERYDAY_KANA_VERBS: Readonly<Record<string, string>> = {
  みる: '1259290', くる: KURU_ID, かう: '1473740', よむ: '1456360',
  まつ: '1410590', つくる: '1597890', おきる: '1223640', ねる: '1360010', はいる: '1465590', でる: '1338240',
  つかう: '1305990', おしえる: '1236900', わすれる: '1519210', あける: '1202450', けす: '1350110', おもう: '1589350',
  すわる: '1291800', たべる: '1358280', のむ: '1169870', おわる: '1589600', はじめる: '1307550', もつ: '1315720',
  のる: '1355120', うる: '1473950',
}

/**
 * True when a kana-written word can only mean entry `id`: among the entries spelled `base` with reading `lemma` that
 * have a kanji form, it is the only common one (of the kuromoji part of speech, when any has it). すき (好き, 隙, 鋤)
 * and はし (橋, 箸, 端) are not; まいにち and がんばる are.
 */
export function soleKanaEntry(ix: DictIndex, id: string, base: string, lemma: string, opts: LookupOptions = {}): boolean {
  const lr = hira(lemma)
  const cands = (ix.byText.get(base) ?? []).filter((w) => w.kanji.length > 0 && w.kana.some((k) => hira(k.text) === lr))
  const posOk = jmdictPos(opts.pos, opts.posDetail, base)
  const ofPos = posOk ? cands.filter((w) => w.sense.some((s) => s.partOfSpeech.some(posOk))) : []
  const pool = ofPos.length > 0 ? ofPos : cands
  const common = pool.filter(isCommon)
  const rivals = common.length > 0 ? common : pool
  return rivals.length === 1 && rivals[0]!.id === id
}

/** The entry with this JMdict id (a quest's `senses:` pin). */
export function entryById(ix: DictIndex, id: string): DictEntry | undefined {
  const w = ix.byId.get(id)
  return w ? toEntry(ix, w) : undefined
}

export async function loadDictIndex(): Promise<DictIndex> {
  const jm = 'data/raw/jmdict-eng.json'
  const kd = 'data/raw/kanjidic2-en.json'
  if (!existsSync(jm) || !existsSync(kd)) throw new Error('Run npm run fetch-data first')
  const jmdict = JSON.parse(await readFile(jm, 'utf8')) as JmdictJson
  const kanjidic = JSON.parse(await readFile(kd, 'utf8')) as KanjidicJson
  return buildDictIndex(jmdict, kanjidic)
}
