// Build-time validation of quests and days.
import type { CompiledNews, CompiledNode, CompiledQuest, Issue, RichText, Token } from './compiled'
import type { CompileCtx, NodeIssue } from './compiler'
import { entryById, SUSPECT_ENTRIES } from '../lang/dict'
import type { DaySource, NodeSource, QuestSource } from './schema'

/** Parses Tatoeba's `id\tlang\ttext` export into id → text. */
export function parseTatoebaTsv(tsv: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const line of tsv.split('\n')) {
    const [id, , text] = line.split('\t')
    if (id && text !== undefined) out.set(id, text.replace(/\r$/, ''))
  }
  return out
}

const KANJI = /[㐀-䶿一-鿿豈-﫿々\u{20000}-\u{3FFFF}]/u
/** Tokens that are only punctuation/symbols (kuromoji tags ASCII '?' as a noun). */
const SYMBOLS_ONLY = /^[\p{P}\p{S}\s]+$/u
const CHARACTER_ID = /^[a-z0-9-]+$/
const norm = (s: string): string => s.normalize('NFKC').trim()

function edges(n: NodeSource): { field: string; to: string }[] {
  switch (n.type) {
    case 'line':
    case 'point':
      return [{ field: 'next', to: n.next }]
    case 'input':
      return [{ field: 'next', to: n.next }, ...(n.branches ?? []).map((b, i) => ({ field: `branches[${i}].next`, to: b.next }))]
    case 'choice':
      return n.options.map((o, i) => ({ field: `options[${i}].next`, to: o.next }))
    case 'branch':
      return [{ field: 'then', to: n.then }, { field: 'else', to: n.else }]
    case 'end':
      return []
  }
}

function checkGraph(src: QuestSource): NodeIssue[] {
  const issues: NodeIssue[] = []
  if (!Object.hasOwn(src.nodes, src.start)) issues.push({ level: 'error', message: `start: unknown node "${src.start}"` })
  for (const [nodeId, n] of Object.entries(src.nodes)) {
    for (const e of edges(n)) {
      if (!Object.hasOwn(src.nodes, e.to)) issues.push({ level: 'error', nodeId, message: `${e.field}: unknown node "${e.to}"` })
    }
  }
  // Reachability is only meaningful on a closed graph; dangling edges would cascade into noise.
  if (issues.length > 0) return issues
  const seen = new Set<string>([src.start])
  const queue = [src.start]
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
    for (const e of edges(src.nodes[id]!)) {
      if (!seen.has(e.to)) {
        seen.add(e.to)
        queue.push(e.to)
      }
    }
  }
  if (![...seen].some((id) => src.nodes[id]?.type === 'end')) {
    issues.push({ level: 'error', message: `no reachable end from start "${src.start}"` })
  }
  for (const nodeId of Object.keys(src.nodes)) {
    if (!seen.has(nodeId)) issues.push({ level: 'warning', nodeId, message: 'unreachable from start' })
  }
  return issues
}

/**
 * A teach word must appear in the node's own text: the runner builds the review card's sentence from it, and
 * srsItemFor looks the word up there. Options, accepted answers and hints don't count (R22).
 */
function ownText(n: CompiledNode): RichText[] {
  if (n.type === 'branch' || n.type === 'end') return []
  return n.text ? [n.text] : []
}

/** Every player-facing text of a node apart from hints: text, options and accepted answers. */
function playerTexts(n: CompiledNode): RichText[] {
  switch (n.type) {
    case 'line':
    case 'point':
      return [n.text]
    case 'input':
      return [n.text, ...n.accept, ...(n.branches ?? []).flatMap((b) => b.accept)]
    case 'choice':
      return [...(n.text ? [n.text] : []), ...n.options.map((o) => o.text)]
    default:
      return []
  }
}

export function allTexts(n: CompiledNode): RichText[] {
  if (n.type === 'branch' || n.type === 'end') return []
  const etiquette = n.type === 'choice' ? n.options.flatMap((o) => (o.etiquette ? [o.etiquette.ja] : [])) : []
  return [...playerTexts(n), n.hints.ja, n.hints.note, ...etiquette]
}

/** An hour and minute merged into one token by `readings:` (八時十分): read by the pin, never a dictionary word. */
const CLOCK_TIME = /^[〇一二三四五六七八九十]+時[〇一二三四五六七八九十]+分$/

function tokenIssue(t: Token): NodeIssue | undefined {
  if (KANJI.test(t.surface) && KANJI.test(t.reading)) return { level: 'error', message: `no reading for "${t.surface}"` }
  if (t.content && t.dictId === undefined && t.posDetail !== '固有名詞' && t.pos !== '接頭詞' && !SYMBOLS_ONLY.test(t.surface) && !CLOCK_TIME.test(t.surface)) {
    return { level: 'warning', message: `"${t.base}" not in dictionary` }
  }
  return undefined
}

/** A warning when a kana-only token links to an entry from `SUSPECT_ENTRIES` (a wrong homophone pick). */
function suspectIssue(t: Token, ctx: CompileCtx, senses: QuestSource['senses']): NodeIssue | undefined {
  if (t.dictId === undefined || KANJI.test(t.surface) || !Object.hasOwn(SUSPECT_ENTRIES, t.dictId)) return undefined
  // An explicit `senses:` pin for this entry is the author's choice.
  for (const k of [t.surface, t.base]) {
    const pin = Object.hasOwn(senses, k) ? senses[k] : undefined
    if (pin !== undefined && typeof pin !== 'string' && 'id' in pin && String(pin.id) === t.dictId) return undefined
  }
  const s = SUSPECT_ENTRIES[t.dictId]!
  if (s.sense !== undefined && (t.sense ?? 0) + 1 !== s.sense) return undefined
  const e = entryById(ctx.dict, t.dictId)
  return { level: 'warning', message: `popup-suspect: "${t.surface}" links to ${e?.kanji[0] ?? e?.kana[0] ?? t.dictId} (${s.reason}); pin the entry under senses:` }
}

function checkNode(nodeId: string, src: NodeSource, n: CompiledNode, ctx: CompileCtx, senses: QuestSource['senses']): NodeIssue[] {
  if (src.type === 'branch' || src.type === 'end' || n.type === 'branch' || n.type === 'end') return []
  const issues: NodeIssue[] = []
  const add = (level: Issue['level'], message: string): void => {
    if (!issues.some((i) => i.message === message)) issues.push({ level, nodeId, message })
  }

  const sp = src.speaker
  if (sp !== undefined && CHARACTER_ID.test(sp) && sp !== 'partner' && !Object.hasOwn(ctx.characters.characters, sp)) {
    add('error', `unknown character "${sp}" (use a characters.yaml id, partner, or a literal label)`)
  }

  const teachTokens = ownText(n).flatMap((r) => r.tokens)
  for (const w of src.teach?.words ?? []) {
    const t = teachTokens.find((x) => x.base === w) ?? teachTokens.find((x) => x.surface === w)
    if (!t) add('error', `teach word not in text: "${w}"`)
    else if (t.dictId === undefined && t.gloss === undefined) {
      add('error', `teach word "${w}" has no dictionary entry: pin one under senses: (JMdict id) or give { gloss: … }`)
    }
  }
  for (const g of src.teach?.grammar ?? []) {
    if (!ctx.grammarIds.has(g)) add('error', `unknown grammar "${g}"`)
  }

  const tatoeba = /^tatoeba:(\d+)$/.exec(src.source)?.[1]
  if (tatoeba !== undefined) {
    const expected = ctx.tatoeba.get(tatoeba)
    if (expected === undefined) add('error', `tatoeba id not found: ${tatoeba}`)
    else if (src.text !== undefined && norm(expected) !== norm(src.text)) {
      add('error', `tatoeba text mismatch: ${tatoeba} is "${expected}"`)
    }
  }

  for (const t of allTexts(n).flatMap((r) => r.tokens)) {
    const i = tokenIssue(t)
    if (i) add(i.level, i.message)
    const sus = suspectIssue(t, ctx, senses)
    if (sus) add(sus.level, sus.message)
  }
  return issues
}

/** Checks a variant-resolved quest source against its compiled form. */
export function checkQuest(src: QuestSource, compiled: CompiledQuest, ctx: CompileCtx): NodeIssue[] {
  const issues = checkGraph(src)
  for (const [nodeId, n] of Object.entries(src.nodes)) {
    const c = compiled.nodes[nodeId]
    if (c) issues.push(...checkNode(nodeId, n, c, ctx, src.senses))
  }
  return issues
}

/** `placeIds`: the ids in places.yaml; omit to skip the away-place check. */
export function checkDay(day: DaySource, questIds: Set<string>, placeIds?: Set<string>): Issue[] {
  const questId = `day${day.day}`
  const dateIssues: Issue[] = []
  if (day.date) {
    const expected = new Date(Date.UTC(2026, 10, 29 + day.day)).toISOString().slice(0, 10)
    if (day.date !== expected) dateIssues.push({ level: 'warning', questId, message: `date ${day.date} does not match day ${day.day} (expected ${expected})` })
  }
  return dateIssues.concat(day.slots.flatMap((s, i): Issue[] =>
    'quest' in s && !questIds.has(s.quest) ? [{ level: 'error', questId, message: `slots[${i}]: unknown quest "${s.quest}"` }] : [],
  ).concat(day.slots.flatMap((s, i): Issue[] =>
    'quest' in s && s.location === 'station' && s.away === undefined ? [{ level: 'warning', questId, message: `slots[${i}]: station slot without away place` }] : [],
  )).concat(day.slots.flatMap((s, i): Issue[] =>
    placeIds && 'away' in s && s.away !== undefined && !placeIds.has(s.away) ? [{ level: 'error', questId, message: `slots[${i}]: unknown place "${s.away}" (away)` }] : [],
  )))
}

/** Line nodes whose `backdrop` is not in places.yaml. */
export function checkBackdrops(src: QuestSource, placeIds: Set<string>): Issue[] {
  return Object.entries(src.nodes).flatMap(([nodeId, n]): Issue[] =>
    n.type === 'line' && n.backdrop !== undefined && !placeIds.has(n.backdrop)
      ? [{ level: 'error', questId: src.id, nodeId, message: `unknown place "${n.backdrop}" (backdrop)` }]
      : [],
  )
}

const NEWS_SENTENCES = { min: 3, max: 6 }

/** Token problems (missing reading, word not in the dictionary) and the sentence count of one news item. */
export function checkNews(news: CompiledNews): NodeIssue[] {
  const issues: NodeIssue[] = []
  const n = news.sentences.length
  if (n < NEWS_SENTENCES.min || n > NEWS_SENTENCES.max) {
    issues.push({ level: 'warning', message: `${n} sentence(s); news items are ${NEWS_SENTENCES.min} to ${NEWS_SENTENCES.max}` })
  }
  for (const t of [news.headline, ...news.sentences].flatMap((r) => r.tokens)) {
    const i = tokenIssue(t)
    if (i && !issues.some((x) => x.message === i.message)) issues.push(i)
  }
  return issues
}

/** A news item needs a day file with the same number (one item per day is checked in the pipeline). */
export function checkNewsDay(day: number, dayNumbers: Set<number>, file: string): Issue[] {
  const questId = `news-day${day}`
  return dayNumbers.has(day) ? [] : [{ level: 'error', questId, message: `no day file for day ${day} (${file})` }]
}
