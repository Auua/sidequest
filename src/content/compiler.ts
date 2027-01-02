// Build-time only (node): YAML source → compiled JSON. Do not import from browser code.
import type { IpadicFeatures, Tokenizer } from 'kuromoji'
import { entryById, EVERYDAY_KANA_VERBS, FUNCTION_NOUNS, hasBorrowedKanji, KANA_VERB_ENTRIES, hasPos, hira, kanjiSpellings, lemmaReading, lookup, soleKanaEntry, type DictIndex, type LookupOptions } from '../lang/dict'
import { digitAnswerForms, digitSpellings, isMergedNumber, kanjiNumberRunEnd, normalizeAnswer, numberForms } from '../lang/normalize'
import { tokenize } from '../lang/tokenizer'
import type {
  CompiledAnswer,
  CompiledDay,
  CompiledGrammar,
  CompiledHints,
  CompiledNews,
  CompiledNode,
  CompiledQuest,
  DictEntry,
  Issue,
  QuestDict,
  RichText,
  Token,
} from './compiled'
import { checkNews, checkQuest } from './issues'
import {
  BODY_REGIONS,
  expandAccept,
  isAcceptGrid,
  matchesWhen,
  KUROMOJI_POS,
  posMatches,
  readingOf,
  type ReadingSpec,
  type CharactersSource,
  type DaySource,
  type GrammarSource,
  type HintsSource,
  type NewsSource,
  type NodeSource,
  type Profile,
  type QuestSource,
  type SensePin,
  newsId,
} from './schema'

export type CompileCtx = {
  tokenizer: Tokenizer<IpadicFeatures>
  dict: DictIndex
  /** Tatoeba sentence id → text. */
  tatoeba: Map<string, string>
  grammarIds: Set<string>
  characters: CharactersSource
}

export type CompileResult = { quest: CompiledQuest; dict: QuestDict; issues: Issue[] }

/** An issue before it is tagged with the quest id and profile. */
export type NodeIssue = Omit<Issue, 'questId'>

// ── Variants ────────────────────────────────────────────────────────────────

const SPOKEN_FIELDS = ['speaker', 'text', 'source', 'hints', 'teach']
const VARIANT_FIELDS: Record<string, string[]> = {
  line: SPOKEN_FIELDS,
  input: [...SPOKEN_FIELDS, 'accept', 'branches'],
  point: [...SPOKEN_FIELDS, 'accept'],
  choice: [...SPOKEN_FIELDS, 'options'],
}
const REGIONS = new Set<string>(BODY_REGIONS)

/** Applies the first matching variant of each node (shallow field replace) and drops `variants`. */
export function resolveVariants(src: QuestSource, profile: Profile): { quest: QuestSource; issues: NodeIssue[] } {
  const issues: NodeIssue[] = []
  const nodes: Record<string, NodeSource> = {}
  for (const [nodeId, node] of Object.entries(src.nodes)) {
    if (!('variants' in node) || node.variants === undefined) {
      nodes[nodeId] = node
      continue
    }
    const { variants, ...base } = node
    const allowed = VARIANT_FIELDS[node.type] ?? []
    let chosen: Record<string, unknown> | undefined
    variants.forEach((v, i) => {
      const { when, ...fields } = v
      const ok: Record<string, unknown> = {}
      for (const [k, val] of Object.entries(fields)) {
        if (val === undefined) continue
        if (!allowed.includes(k)) {
          issues.push({ level: 'error', nodeId, message: `variant field "${k}" (variants[${i}]) is not allowed on a ${node.type} node` })
        } else if (node.type === 'point' && k === 'accept' && !(val as string[]).every((r) => REGIONS.has(r))) {
          issues.push({ level: 'error', nodeId, message: `variant field "accept" (variants[${i}]) must list body-region ids` })
        } else ok[k] = val
      }
      if (chosen === undefined && matchesWhen(when, profile)) chosen = ok
    })
    nodes[nodeId] = { ...base, ...chosen } as NodeSource
  }
  return { quest: { ...src, nodes }, issues }
}

// ── Rich text ──────────────────────────────────────────────────────────────

const PLAYER = '{player}'
const playerToken = (): Token => ({ surface: PLAYER, reading: '', base: PLAYER, pos: 'player', posDetail: '', content: false, ruby: [] })
const NAME_SUFFIXES = new Set(['さん', 'くん', 'ちゃん', 'さま', '様'])
const KANJI = /[㐀-䶿一-鿿豈-﫿々]/
const PREFIX_ONLY: LookupOptions = { filter: (w) => hasPos(w, 'pref') }

/** A change `TextCompiler.tokens` or `answer` makes to the compiler's state, replayed when a cached result is reused. */
type Effect = { kind: 'entry'; entry: DictEntry } | { kind: 'pin'; key: string } | { kind: 'inflected'; key: string; base: string }
/**
 * Compiled texts and answers of one quest, by text, with the state changes they made. The four profiles of a quest
 * share it: `readings:` and `senses:` cannot vary by profile, so the same text compiles the same way in each. Cached
 * tokens and answers end up shared by the profiles' compiled quests: never mutate them after compiling.
 */
type TextCache = Map<string, { value: Token[] | CompiledAnswer; effects: Effect[] }>

/** Helper verbs still typed in kanji: いたす (致す), くださる (下さい), いただく／いただける (頂く). */
const HELPER_KANJI = new Set(['いたす', 'くださる', 'いただく', 'いただける'])

/** Other everyday readings of a token, as [surface or base, reading prefix, spoken prefix]: 何 なに／なん, 暖かい あったかい. */
const SPOKEN_READINGS: [string, string, string][] = [
  ['何', 'なに', 'なん'], ['何', 'なん', 'なに'], ['暖かい', 'あたたか', 'あったか'], ['温かい', 'あたたか', 'あったか'],
]

/** Particles 何 may be read なに before (何を, 何が, 何か); なに is also fine at the end. */
const NANI_BEFORE = new Set(['を', 'が', 'も', 'に', 'か', 'へ'])
/** Particles that never follow なん (なんを, なんが: 何 is なに there, and 何に is なにに). */
const NAN_NEVER_BEFORE = new Set(['を', 'が', 'に', 'へ'])

/**
 * Whether 何 read `to` fits before the next token. Both なに and なん are accepted unless a known-wrong context
 * follows: nothing before a counter (kuromoji's own reading stands: 何日 なんにち, not なににち); なに only before
 * NANI_BEFORE or at the end (not なにようび, なにでも); なん anywhere except before the particles を／が／に／へ.
 * Kuromoji splits なんだろう／なんでしたか／なんていう／なんじゃない／なんぐらい into several tokens, so what follows
 * is not enumerated.
 */
function nanContext(to: string, next: Token | undefined): boolean {
  if (next?.pos === '名詞' && next.posDetail === '接尾') return false
  if (to === 'なに') return next === undefined || next.pos === '記号' || (next.pos === '助詞' && NANI_BEFORE.has(next.surface))
  return !(next?.pos === '助詞' && NAN_NEVER_BEFORE.has(next.surface))
}

/** Tokens kuromoji fuses 何 into where both readings are standard (何で adverb, 何て, 何語); not 何曜日／何時／何人. */
const FUSED_NANI = new Set(['何で', '何て', '何語'])

/** The token's reading with each spoken alternative applied (何 なに／なん in context, 暖かい あったかい). */
function spokenReadings(t: Token, next: Token | undefined): string[] {
  const out: string[] = []
  for (const [key, from, to] of SPOKEN_READINGS) {
    if ((t.surface === key || t.base === key || (key === '何' && FUSED_NANI.has(t.surface)) || (key.endsWith('い') && t.surface.startsWith(key.slice(0, -1)))) && t.reading.startsWith(from)) {
      // a token that fuses 何 with what follows (何で, 何て: one adverb) has no next token to check
      if (key === '何' && t.surface === key && !nanContext(to, next)) continue
      out.push(to + t.reading.slice(from.length))
    }
  }
  return out
}

class TextCompiler {
  readonly dict: QuestDict = {}
  /** `senses:` keys that matched some token. */
  readonly usedPins = new Set<string>()
  /** `readings:` keys that matched an inflected token (surface differs from its dictionary base), key → base. */
  readonly inflectedReadings = new Map<string, string>()
  /** The kana of each `readings:` override, for the tokenizer. */
  private readonly readingKana: Record<string, { reading: string; pos?: string }>
  /** The effects of the text being compiled, while it is compiled for the cache. */
  private recording: Effect[] | undefined
  constructor(
    private ctx: CompileCtx,
    private readings: Record<string, ReadingSpec>,
    private senses: Record<string, SensePin> = {},
    private cache: TextCache = new Map(),
  ) {
    this.readingKana = Object.fromEntries(Object.entries(readings).map(([k, v]) => [k, { reading: readingOf(v), ...(typeof v === 'object' && v.pos ? { pos: KUROMOJI_POS[v.pos] } : {}) }]))
  }

  /** Applies a state change (and records it for the text being cached). */
  private apply(e: Effect): void {
    if (e.kind === 'entry') this.dict[e.entry.id] = e.entry
    else if (e.kind === 'pin') this.usedPins.add(e.key)
    else this.inflectedReadings.set(e.key, e.base)
    this.recording?.push(e)
  }

  /** `compute()` once per key for the cache's lifetime; a cached result replays the state changes it made. */
  private cached<T extends Token[] | CompiledAnswer>(key: string, compute: () => T): T {
    const hit = this.cache.get(key)
    if (hit) {
      for (const e of hit.effects) this.apply(e)
      return hit.value as T
    }
    const outer = this.recording
    const effects: Effect[] = []
    this.recording = effects
    let value: T
    try {
      value = compute()
    } finally {
      this.recording = outer
    }
    outer?.push(...effects)
    this.cache.set(key, { value, effects })
    return value
  }

  tokens(text: string): Token[] {
    return [...this.cached(`t:${text}`, () => this.compileTokens(text))]
  }

  private compileTokens(text: string): Token[] {
    const out: Token[] = []
    text.split(PLAYER).forEach((piece, i) => {
      if (i > 0) out.push(playerToken())
      const toks = piece ? tokenize(this.ctx.tokenizer, piece, this.readingKana) : []
      // {player}さん: kuromoji sees さん at the start of a piece as a noun (酸, "acid"); after a name it is a suffix.
      const first = toks[0]
      if (i > 0 && first && NAME_SUFFIXES.has(first.surface)) toks[0] = { ...first, posDetail: '接尾' }
      out.push(...toks.map((t, j) => this.attach(asAdjectiveIi(t, toks[j + 1]), toks[j + 1])))
    })
    return out
  }

  rich(text: string): RichText {
    return { raw: text, tokens: this.tokens(text) }
  }

  hints(h: HintsSource): CompiledHints {
    return { ja: this.rich(h.ja), note: this.rich(h.note), en: h.en }
  }

  answer(raw: string): CompiledAnswer {
    return this.cached(`a:${raw}`, () => this.compileAnswer(raw))
  }

  private compileAnswer(raw: string): CompiledAnswer {
    const tokens = this.tokens(raw)
    const readingNorm = normalizeAnswer(tokens.map((t) => t.reading).join(''))
    const norm = normalizeAnswer(raw)
    // an answer written with kanji numerals (二十枚) also takes the number in digits (20枚) and in kana
    const digitForms = digitAnswerForms(tokens)
    const altNorms = [...new Set([...numberForms(tokens), ...digitForms])].filter((f) => f !== norm && f !== readingNorm)
    const segs = this.spellings(tokens, digitForms.length > 0)
    return { raw, norm, readingNorm, ...(altNorms.length ? { altNorms } : {}), ...(segs ? { segs } : {}), tokens }
  }

  /**
   * Per token, every normalized spelling it may be typed in: as written, its kana, and the other standard kanji forms
   * of its JMdict entry (`kanjiSpellings`). Undefined when that allows nothing beyond the whole answer as written or
   * in kana.
   */
  private spellings(tokens: Token[], inDigits: boolean): string[][] | undefined {
    const segs: string[][] = []
    // a number and its counter, made one segment once their own tokens are done, so its digit forms can be added
    let chunk: { from: number; end: number; forms: string[] } | undefined
    const closeChunk = (i: number): void => {
      if (!chunk || i < chunk.end) return
      const own = segs.splice(chunk.from).reduce((a, seg) => a.flatMap((x) => seg.map((y) => x + y)), [''])
      const seg = [...new Set([...own, ...chunk.forms])]
      if (own.length === 1 && seg.length > 1) multi++
      segs.push(seg)
      chunk = undefined
    }
    let multi = 0
    let beyondTwo = false
    let runEnd = 0
    for (const [i, t] of tokens.entries()) {
      if (i < runEnd) continue
      closeChunk(i)
      const digit = inDigits && !chunk ? digitSpellings(tokens, i) : undefined
      if (digit) chunk = { from: segs.length, ...digit }
      // a kanji number (二十一, 十 + 一時間) is typed as a whole: its tokens' spellings never mix (10 + 1 is not 十一)
      const end = kanjiNumberRunEnd(tokens, i)
      if (end > i) {
        runEnd = end
        const run = tokens.slice(i, end)
        const whole = [...new Set([normalizeAnswer(run.map((x) => x.surface).join('')), normalizeAnswer(run.map((x) => x.reading).join(''))])]
        if (whole.length > 1) multi++
        segs.push(whole)
        continue
      }
      const surface = normalizeAnswer(t.surface)
      const reading = normalizeAnswer(t.reading)
      const lemma = t.baseReading ?? lemmaReading(t.surface, t.reading, t.base)
      const id = lemma !== undefined ? this.spellingEntry(t, lemma, tokens[i - 1]) : undefined
      const fromDict = id !== undefined ? kanjiSpellings(this.ctx.dict, id, t.reading, lemma!) : []
      // a number merged with its counter by `readings:` (2枚 にまい) may be typed 2まい
      const merged = isMergedNumber(t.surface) ? numberForms([t]) : []
      // the pronoun わたし may be typed 私 (kana わたし has homophones, so it has no entry of its own); あたし and 僕 are other words
      const watashi = t.surface === 'わたし' && t.pos === '名詞' && t.posDetail === '代名詞' ? ['私'] : []
      const seg = [...new Set([surface, reading, ...fromDict.map(normalizeAnswer), ...merged, ...watashi, ...spokenReadings(t, tokens[i + 1]).map(normalizeAnswer)])].filter((x) => x !== '')
      if (seg.length === 0) continue
      if (seg.length > 1) multi++
      if (seg.some((x) => x !== surface && x !== reading)) beyondTwo = true
      segs.push(seg)
    }
    closeChunk(tokens.length)
    return multi > 1 || beyondTwo ? segs : undefined
  }

  /**
   * The entry whose other spellings the token may be typed in, when it is certain enough: the token is written with
   * kanji, pinned with `senses:`, an everyday verb in kana (`EVERYDAY_KANA_VERBS`), a kana function noun
   * (`FUNCTION_NOUNS`: ほう 方), いい (良い), or a kana word with no common homophone (`soleKanaEntry`). A kana verb
   * after て／で gets none, nor does a helper verb other than the humble いたす (失礼いたします 失礼致します) くださる (ください 下さい) and いただく／いただける (いただきます 頂きます).
   */
  private spellingEntry(t: Token, lemma: string, prev: Token | undefined): string | undefined {
    if (KANJI.test(t.surface) || KANJI.test(t.base) || this.pinFor(t)) return t.dictId
    const l = hira(lemma)
    // A helper verb after て／で (〜てみる, 〜てくる, 〜ていく) is written in kana.
    if (t.pos === '動詞' && !HELPER_KANJI.has(l) && (t.posDetail === '非自立' || prev?.surface === 'て' || prev?.surface === 'で')) return undefined
    if (t.pos === '動詞' && Object.hasOwn(EVERYDAY_KANA_VERBS, l)) return EVERYDAY_KANA_VERBS[l]
    if (t.pos === '名詞' && t.posDetail === '非自立' && Object.hasOwn(FUNCTION_NOUNS, l)) return FUNCTION_NOUNS[l]!.id
    if (t.dictId === undefined) return undefined
    if (hasBorrowedKanji(t.dictId)) return t.dictId
    return soleKanaEntry(this.ctx.dict, t.dictId, t.base, lemma, { pos: t.pos, posDetail: t.posDetail }) ? t.dictId : undefined
  }

  /** The `senses:` pin for a token (by surface, then base). */
  private pinFor(t: Token): SensePin | undefined {
    for (const k of [t.surface, t.base]) {
      if (Object.hasOwn(this.senses, k) && posMatches(this.senses[k]!.pos, t.pos)) {
        this.apply({ kind: 'pin', key: k })
        return this.senses[k]
      }
    }
    return undefined
  }

  /**
   * Links a content token to its JMdict entry, matched on the dictionary form and its reading (空い（あい）→ 空く／あく).
   * A `senses:` pin wins (and also links non-content tokens such as ずつ). Prefixes (接頭詞) only link to `pref`
   * entries, so ご never becomes 五. Kana function nouns (`FUNCTION_NOUNS`: ほう 方) and kana verbs in
   * `KANA_VERB_ENTRIES` (いう 言う) link to their fixed entry.
   */
  private attach(t0: Token, next: Token | undefined): Token {
    let t = t0
    const found = Object.hasOwn(this.readings, t.surface) ? this.readings[t.surface] : undefined
    const spec = found !== undefined && posMatches(typeof found === 'object' ? found.pos : undefined, t.pos) ? found : undefined
    const newBase = typeof spec === 'object' ? spec.base : undefined
    if (newBase !== undefined) t = { ...t, base: newBase }
    else if (t.content && t.surface !== t.base && spec !== undefined) this.apply({ kind: 'inflected', key: t.surface, base: t.base })
    const pin = this.pinFor(t)
    if (!t.content && !pin) return t
    // The causative せる／させる (食べさせて, 行かせる) is an ending, not 競る (to compete); only a pin links it.
    if (!pin && t.pos === '動詞' && t.posDetail === '接尾' && CAUSATIVES.has(t.base)) return t
    const given = typeof spec === 'object' ? spec.baseReading : undefined
    const lemma = given !== undefined ? hira(given) : lemmaReading(t.surface, t.reading, t.base)
    let out: Token = t
    let e: DictEntry | undefined
    const fn = t.pos === '名詞' && t.posDetail === '非自立' && Object.hasOwn(FUNCTION_NOUNS, hira(t.base)) ? FUNCTION_NOUNS[hira(t.base)] : undefined
    const kanaVerb = t.pos === '動詞' && !KANJI.test(t.base) && Object.hasOwn(KANA_VERB_ENTRIES, hira(t.base)) ? KANA_VERB_ENTRIES[hira(t.base)] : undefined
    if (pin && 'gloss' in pin) out = { ...t, gloss: pin.gloss }
    else if (pin) {
      e = entryById(this.ctx.dict, pin.id)
      if (pin.sense !== undefined) out = { ...t, sense: pin.sense - 1 }
    } else if (fn) {
      e = entryById(this.ctx.dict, fn.id)
      if (fn.senseBeforeGa !== undefined && next?.surface === 'が') out = { ...t, sense: fn.senseBeforeGa - 1 }
    } else if (kanaVerb) {
      e = entryById(this.ctx.dict, kanaVerb)
    } else {
      const opts: LookupOptions = { ...(t.pos === '接頭詞' ? PREFIX_ONLY : {}), pos: t.pos, posDetail: t.posDetail }
      e =
        lookup(this.ctx.dict, t.base, lemma ?? t.reading, opts) ??
        (t.surface !== t.base ? lookup(this.ctx.dict, t.surface, t.reading, opts) : undefined)
    }
    // The card's reading: the quest's override, the entry's kana for this reading, or the rebuilt dictionary form.
    const overridden = spec !== undefined
    const lr = lemma !== undefined ? hira(lemma) : undefined
    const matched = lr !== undefined ? e?.kana.find((k) => hira(k) === lr) : undefined
    let baseReading = e ? (matched ?? (overridden ? lemma : undefined)) : lemma !== t.reading ? lemma : undefined
    if (e && KANJI.test(t.base)) {
      // The override of the dictionary form as written; for an inflected token only `baseReading` is one.
      const pinned = given ?? (spec !== undefined && t.surface === t.base ? readingOf(spec) : undefined)
      // JMdict may list a katakana form first (眼鏡: メガネ before めがね).
      baseReading = pinned !== undefined ? pinnedReading(t.base, pinned, baseReading) : hiraganaForm(e, baseReading ?? e.kana[0])
    }
    if (baseReading !== undefined && baseReading !== (e?.kana[0] ?? t.reading)) out = { ...out, baseReading }
    if (!e) return out
    this.apply({ kind: 'entry', entry: e })
    return { ...out, dictId: e.id }
  }
}

const CAUSATIVES = new Set(['せる', 'させる'])

const KATAKANA = /^[ァ-ヺー]+$/

const KATAKANA_RUNS = /[ァ-ヺー]+/g

/**
 * The card reading under a pin. `current` (the entry's form) stays when it reads as the pin does and its katakana is in
 * the word as written (レジ袋 レジぶくろ; not 眼鏡 メガネ). Else the pin, its katakana restored from the word, since a
 * pin is written in hiragana (段ボール だんぼーる → だんボール).
 */
function pinnedReading(word: string, pin: string, current: string | undefined): string {
  if (current !== undefined && hira(current) === hira(pin) && (current.match(KATAKANA_RUNS) ?? []).every((run) => word.includes(run))) return current
  return (word.match(KATAKANA_RUNS) ?? []).reduce((r, run) => r.replace(hira(run), run), pin)
}

/** The entry's hiragana spelling of a katakana reading; the reading itself when it lists none (珈琲 コーヒー). */
const hiraganaForm = (e: DictEntry, reading: string | undefined): string | undefined =>
  reading !== undefined && KATAKANA.test(reading) ? (e.kana.find((k) => !KATAKANA.test(k) && hira(k) === hira(reading)) ?? reading) : reading

/** What may follow the adjective いい but not the verb stem いい (言い): the end, a symbol, the copula, ね／よ／か, そう. */
const AFTER_ADJ_II = new Set(['です', 'でしょ', 'だ', 'よ', 'ね', 'か', 'より', 'そう', 'けど'])

/**
 * kuromoji reads some kana いい as the stem of 言う (ちょうどいい」, でもいいです, ちょっといい？). Before the end, a
 * symbol or a word in `AFTER_ADJ_II` the verb stem cannot stand, so the token is the adjective いい; といいます stays 言う.
 */
function asAdjectiveIi(t: Token, next: Token | undefined): Token {
  if (t.surface !== 'いい' || t.base !== 'いう' || t.pos !== '動詞') return t
  if (next !== undefined && next.pos !== '記号' && !AFTER_ADJ_II.has(next.surface)) return t
  return { ...t, base: 'いい', pos: '形容詞', posDetail: '自立' }
}

/** `readings:` overrides that hit an inflected token: the review card shows the base word's reading, not the override. */
function checkReadings(tc: TextCompiler): NodeIssue[] {
  return [...tc.inflectedReadings].map(([key, base]) => ({
    level: 'warning',
    message: `readings "${key}" overrides an inflected token (base "${base}"); its card will show the base word`,
  }))
}

/** `senses:` pins that name an unknown entry or sense, or match no word (checked after compiling). */
function checkPins(senses: Record<string, SensePin>, tc: TextCompiler, dict: DictIndex): NodeIssue[] {
  const issues: NodeIssue[] = []
  for (const [k, pin] of Object.entries(senses)) {
    if (!tc.usedPins.has(k)) issues.push({ level: 'warning', message: `senses.${k}: matches no word in this quest` })
    if ('gloss' in pin) continue
    const w = dict.byId.get(pin.id)
    if (!w) issues.push({ level: 'error', message: `senses.${k}: unknown JMdict id ${pin.id}` })
    else if (pin.sense !== undefined && pin.sense > w.sense.length) {
      issues.push({ level: 'error', message: `senses.${k}: JMdict ${pin.id} has ${w.sense.length} senses, not ${pin.sense}` })
    }
  }
  return issues
}

// ── Quests ─────────────────────────────────────────────────────────────────

function compileNode(n: NodeSource, tc: TextCompiler): CompiledNode {
  if (n.type === 'branch' || n.type === 'end') return n
  const teach = n.teach ?? { words: [], grammar: [] }
  const spoken = {
    ...(n.speaker !== undefined && { speaker: n.speaker }),
    source: n.source,
    hints: tc.hints(n.hints),
    teachIds: [...teach.words.map((w) => `word:${w}`), ...teach.grammar.map((g) => `grammar:${g}`)],
    ...(n.effects !== undefined && { effects: n.effects }),
  }
  switch (n.type) {
    case 'line':
      return { type: 'line', ...spoken, style: n.style, ...(n.backdrop ? { backdrop: n.backdrop } : {}), text: tc.rich(n.text), next: n.next }
    case 'input':
      return {
        type: 'input',
        ...spoken,
        text: tc.rich(n.text),
        accept: expandAccept(n.accept).map((a) => tc.answer(a)),
        ...(n.accept.some(isAcceptGrid) && { acceptSrc: n.accept }),
        next: n.next,
        ...(n.branches !== undefined && {
          branches: n.branches.map((b) => ({
            accept: expandAccept(b.accept).map((a) => tc.answer(a)),
            ...(b.accept.some(isAcceptGrid) && { acceptSrc: b.accept }),
            next: b.next,
          })),
        }),
      }
    case 'point':
      return { type: 'point', ...spoken, map: n.map, text: tc.rich(n.text), accept: [...n.accept], next: n.next }
    case 'choice':
      return {
        type: 'choice',
        ...spoken,
        ...(n.text !== undefined && { text: tc.rich(n.text) }),
        options: n.options.map((o) => ({
          text: tc.rich(o.text),
          ...(o.en !== undefined && { en: o.en }),
          next: o.next,
          ...(o.effects !== undefined && { effects: o.effects }),
          ...(o.etiquette !== undefined && { etiquette: { ja: tc.rich(o.etiquette.ja), en: o.etiquette.en } }),
        })),
      }
  }
}

/** Text caches by quest source and context, so a quest's profiles reuse each other's compiled texts. */
const textCaches = new WeakMap<QuestSource, WeakMap<CompileCtx, TextCache>>()

function textCache(src: QuestSource, ctx: CompileCtx): TextCache {
  let byCtx = textCaches.get(src)
  if (!byCtx) textCaches.set(src, (byCtx = new WeakMap()))
  let cache = byCtx.get(ctx)
  if (!cache) byCtx.set(ctx, (cache = new Map()))
  return cache
}

/** Compiles one quest for one profile. Every issue is prefixed with `[<profile>] `. */
export function compileQuest(src: QuestSource, ctx: CompileCtx, profile: Profile): CompileResult {
  const { quest: resolved, issues: variantIssues } = resolveVariants(src, profile)
  const tc = new TextCompiler(ctx, resolved.readings, resolved.senses, textCache(src, ctx))
  const nodes: Record<string, CompiledNode> = {}
  for (const [id, n] of Object.entries(resolved.nodes)) nodes[id] = compileNode(n, tc)
  const quest: CompiledQuest = {
    id: src.id,
    title: src.title,
    review: src.review,
    presentation: src.presentation,
    profiles: src.profiles,
    readings: src.readings,
    start: src.start,
    profile,
    nodes,
    vaultKnown: [],
  }
  const issues = [...variantIssues, ...checkQuest(resolved, quest, ctx), ...checkPins(resolved.senses, tc, ctx.dict), ...checkReadings(tc)].map((i) => ({
    ...i,
    questId: src.id,
    message: `[${profile}] ${i.message}`,
  }))
  return { quest, dict: tc.dict, issues }
}

// ── Days and grammar ───────────────────────────────────────────────────────

/** Adds each quest slot's `profiles` (unknown quests get none; `checkDay` reports them). */
export function compileDay(day: DaySource, questProfiles: Map<string, Profile[]>): CompiledDay {
  return {
    ...day,
    slots: day.slots.map((s) => ('quest' in s ? { ...s, profiles: questProfiles.get(s.quest) ?? [] } : s)),
  }
}

/** Compiles grammar notes; `dict` holds the JMdict entries their example tokens link to (shipped as grammar-dict.json). */
export function compileGrammar(notes: GrammarSource[], ctx: CompileCtx): { grammar: CompiledGrammar; dict: QuestDict } {
  const grammar: CompiledGrammar = {}
  const tc = new TextCompiler(ctx, {})
  for (const g of notes) grammar[g.id] = { ...g, exampleTexts: g.examples.map((e) => tc.rich(e.ja)) }
  return { grammar, dict: tc.dict }
}

// ── News ───────────────────────────────────────────────────────────────────

/** Splits after each 。！？ (keeping it); line breaks and surrounding space are dropped. */
export function splitSentences(text: string): string[] {
  return (text.replace(/\s+/g, ' ').trim().match(/[^。！？]+[。！？]*/g) ?? []).map((s) => s.trim()).filter(Boolean)
}

/** Compiles one news item with the same text compiler as quests; `dict` holds the entries its tokens link to. */
export function compileNews(src: NewsSource, ctx: CompileCtx): { news: CompiledNews; dict: QuestDict; issues: Issue[] } {
  const tc = new TextCompiler(ctx, src.readings, src.senses)
  const id = newsId(src.day)
  const news: CompiledNews = {
    id,
    day: src.day,
    headline: tc.rich(src.headline),
    sentences: splitSentences(src.text).map((s) => tc.rich(s)),
    en: src.en,
    review: src.review,
  }
  const issues = [...checkNews(news), ...checkPins(src.senses, tc, ctx.dict), ...checkReadings(tc)].map((i) => ({ ...i, questId: id }))
  return { news, dict: tc.dict, issues }
}
