// Markdown export of a compiled quest for human / AI review (Review Focus 2: readings are visible).
import { srsItemFor } from '../srs/items'
import { gridSize, isAcceptGrid, type AcceptEntry } from './schema'
import type { CompiledAnswer, CompiledNews, CompiledNode, CompiledQuest, QuestDict, RichText, Token } from './compiled'

const HEADER = ['node', 'speaker', '日本語', '読み', 'hints.ja', 'note', 'en', 'source', '→ next']

const cell = (s: string | undefined): string => (s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>')
const row = (cells: (string | undefined)[]): string => `| ${cells.map(cell).join(' | ')} |`

/**
 * The reading a learner would see: token readings joined, punctuation and spaces dropped, `{player}` kept. A space
 * between two Latin-letter words is kept (rainy season).
 */
export function readingOf(tokens: Token[]): string {
  let out = ''
  let spaced = false
  for (const t of tokens) {
    if (t.pos === '記号') {
      spaced ||= /\s/.test(t.surface)
      continue
    }
    const next = t.pos === 'player' ? t.surface : t.reading
    out += spaced && /[A-Za-z]$/.test(out) && /^[A-Za-z]/.test(next) ? ` ${next}` : next
    spaced = false
  }
  return out
}
const yomi = (r: RichText | undefined): string => (r ? readingOf(r.tokens) : '')

/** What the review card of each teach id shows: `label · reading · gloss` for words, the id for grammar. */
function teachCards(n: Extract<CompiledNode, { teachIds: string[] }>, dict: QuestDict): string {
  const sentence = n.text ?? { raw: '', tokens: [] }
  return n.teachIds
    .map((id) => {
      if (!id.startsWith('word:')) return id
      const it = srsItemFor(id, { sentence, en: '', questId: '', dict, grammar: {} })
      return [it?.label ?? id.slice(5), it?.reading ?? '?', it?.meaning || '(no meaning)'].join(' · ')
    })
    .join(' / ')
}

/** `prefix {…} × core {…} (N answers)`: a grid is never printed expanded. */
export const gridLabel = (g: Extract<AcceptEntry, object>): string =>
  `prefix {${g.prefix.map((p) => p || '∅').join(', ')}} × core {${g.core.join(', ')}} (${gridSize(g)} answers)`

/**
 * Accepted answers and readings for the table: plain ones in full, grids compact. A grid's readings are shown for its
 * diagonal only (`prefix[0] + core[j]` and `prefix[i] + core[0]`, P+C-1 answers) so every prefix and core is read once.
 */
function acceptCells(accept: CompiledAnswer[], src: AcceptEntry[] | undefined): [string, string] {
  if (src === undefined) return [accept.map((a) => a.raw).join(' / '), accept.map((a) => a.readingNorm).join(' / ')]
  const byRaw = new Map(accept.map((a) => [a.raw, a]))
  const reading = (raw: string): string => byRaw.get(raw)?.readingNorm ?? '?'
  const raws: string[] = []
  const readings: string[] = []
  for (const e of src) {
    if (!isAcceptGrid(e)) {
      raws.push(e)
      readings.push(reading(e))
      continue
    }
    raws.push(gridLabel(e))
    const [p0 = ''] = e.prefix
    const [c0 = ''] = e.core
    const diag = [...e.core.map((c) => p0 + c), ...e.prefix.slice(1).map((p) => p + c0)]
    readings.push(...diag.map(reading))
  }
  return [raws.join(' / '), readings.join(' / ')]
}

function rows(id: string, n: CompiledNode, dict: QuestDict): string[] {
  if (n.type === 'branch') return [row([id, '', `(branch ${JSON.stringify(n.if)})`, '', '', '', '', '', `→ ${n.then} / else → ${n.else}`])]
  if (n.type === 'end') return [row([id, '', '(end)', '', '', '', '', '', ''])]
  // Where the node continues: lines, inputs and points have one `next` (inputs also list their branch targets);
  // a choice's edges are on its option rows.
  const next =
    n.type === 'choice'
      ? ''
      : [`→ ${n.next}`, ...(n.type === 'input' ? (n.branches ?? []).map((b, i) => `branch ${i + 1} → ${b.next}`) : [])].join('; ')
  const main = row([id, n.speaker, n.text?.raw ?? '', yomi(n.text), n.hints.ja.raw, n.hints.note.raw, n.hints.en, n.source, next])
  const extra: string[] = []
  if (n.type === 'input') {
    const [raw, yo] = acceptCells(n.accept, n.acceptSrc)
    extra.push(row([`${id} (accept)`, '(player)', raw, yo, '', '', '', '', `→ ${n.next}`]))
    n.branches?.forEach((b, i) => {
      const [braw, byo] = acceptCells(b.accept, b.acceptSrc)
      extra.push(row([`${id} (accept, branch ${i + 1})`, '(player)', braw, byo, '', '', '', '', `→ ${b.next}`]))
    })
  }
  if (n.type === 'point') extra.push(row([`${id} (accept)`, '(player)', n.accept.join(' / '), '', '', '', '', '', `→ ${n.next}`]))
  if (n.type === 'choice') {
    n.options.forEach((o, i) => {
      extra.push(row([`${id} (${i + 1})`, '(player)', o.text.raw, yomi(o.text), '', '', o.en, '', `→ ${o.next}`]))
      if (o.etiquette) extra.push(row([`${id} (${i + 1} etiquette)`, '', o.etiquette.ja.raw, yomi(o.etiquette.ja), '', '', o.etiquette.en, '', '']))
    })
  }
  if (n.teachIds.length > 0) extra.push(row([`${id} (teach)`, '', teachCards(n, dict), '', '', '', '', '', '']))
  return [main, ...extra]
}

/** One profile's table. `profiles` labels the heading (default: the quest's own profile); `dict` fills the teach cards. */
export function exportReviewMarkdown(quest: CompiledQuest, profiles: string[] = [quest.profile], dict: QuestDict = {}): string {
  const overrides = Object.entries(quest.readings).map(([k, v]) => `${k}→${typeof v === 'string' ? v : v.reading + (v.base ? `（${v.base}）` : '')}`).join(', ')
  return [
    `## ${quest.title} (${quest.id}) — profile${profiles.length > 1 ? 's' : ''} ${profiles.join(', ')}`,
    '',
    `review: ${quest.review} · presentation: ${quest.presentation} · readings overrides: ${overrides || '(none)'}`,
    '',
    row(HEADER),
    row(HEADER.map(() => '---')),
    ...Object.entries(quest.nodes).flatMap(([id, n]) => rows(id, n, dict)),
    '',
  ].join('\n')
}

/**
 * All profiles of one quest, with identical tables collapsed into one labelled with every profile it covers.
 * Only profiles whose variants really change the text get a table of their own (keeps AI-review prompts small).
 */
export function exportReviewMarkdownAll(quests: CompiledQuest[], dict: QuestDict = {}): string {
  const groups = new Map<string, { quest: CompiledQuest; profiles: string[] }>()
  for (const q of quests) {
    const key = exportReviewMarkdown(q, ['*'], dict)
    const g = groups.get(key)
    if (g) g.profiles.push(q.profile)
    else groups.set(key, { quest: q, profiles: [q.profile] })
  }
  return [...groups.values()].map((g) => exportReviewMarkdown(g.quest, g.profiles, dict)).join('\n')
}

/** A news item for review: headline, numbered sentences with their readings, and the English. */
export function exportNewsMarkdown(news: CompiledNews): string {
  return [
    `## News, day ${news.day} (${news.id})`,
    '',
    `review: ${news.review}`,
    '',
    `Headline: ${news.headline.raw}`,
    `Reading: ${readingOf(news.headline.tokens)}`,
    '',
    ...news.sentences.flatMap((s, i) => [`${i + 1}. ${s.raw}`, `   読み: ${readingOf(s.tokens)}`]),
    '',
    `English: ${news.en}`,
    '',
  ].join('\n')
}
