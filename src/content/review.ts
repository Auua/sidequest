// Markdown export of a compiled quest for human / AI review (Review Focus 2: readings are visible).
import type { CompiledNode, CompiledQuest, RichText, Token } from './compiled'

const HEADER = ['node', 'speaker', '日本語', '読み', 'hints.ja', 'note', 'en', 'source']

const cell = (s: string | undefined): string => (s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>')
const row = (cells: (string | undefined)[]): string => `| ${cells.map(cell).join(' | ')} |`

/** The reading a learner would see: token readings joined, punctuation dropped, `{player}` kept. */
export function readingOf(tokens: Token[]): string {
  return tokens
    .filter((t) => t.pos !== '記号')
    .map((t) => (t.pos === 'player' ? t.surface : t.reading))
    .join('')
}
const yomi = (r: RichText | undefined): string => (r ? readingOf(r.tokens) : '')

function rows(id: string, n: CompiledNode): string[] {
  if (n.type === 'branch') return [row([id, '', `(branch ${JSON.stringify(n.if)} → ${n.then} / ${n.else})`, '', '', '', '', ''])]
  if (n.type === 'end') return [row([id, '', '(end)', '', '', '', '', ''])]
  const main = row([id, n.speaker, n.text?.raw ?? '', yomi(n.text), n.hints.ja.raw, n.hints.note.raw, n.hints.en, n.source])
  const extra: string[] = []
  if (n.type === 'input') {
    extra.push(row([`${id} (accept)`, '(player)', n.accept.map((a) => a.raw).join(' / '), n.accept.map((a) => a.readingNorm).join(' / '), '', '', '', '']))
  }
  if (n.type === 'point') extra.push(row([`${id} (accept)`, '(player)', n.accept.join(' / '), '', '', '', '', '']))
  if (n.type === 'choice') {
    n.options.forEach((o, i) => {
      extra.push(row([`${id} (${i + 1})`, '(player)', o.text.raw, yomi(o.text), '', '', o.en, `→ ${o.next}`]))
      if (o.etiquette) extra.push(row([`${id} (${i + 1} etiquette)`, '', o.etiquette.ja.raw, yomi(o.etiquette.ja), '', '', o.etiquette.en, '']))
    })
  }
  if (n.teachIds.length > 0) extra.push(row([`${id} (teach)`, '', n.teachIds.join(', '), '', '', '', '', '']))
  return [main, ...extra]
}

export function exportReviewMarkdown(quest: CompiledQuest): string {
  const overrides = Object.entries(quest.readings).map(([k, v]) => `${k}→${v}`).join(', ')
  return [
    `## ${quest.title} (${quest.id}) — profile ${quest.profile}`,
    '',
    `review: ${quest.review} · presentation: ${quest.presentation} · readings overrides: ${overrides || '(none)'}`,
    '',
    row(HEADER),
    row(HEADER.map(() => '---')),
    ...Object.entries(quest.nodes).flatMap(([id, n]) => rows(id, n)),
    '',
  ].join('\n')
}
