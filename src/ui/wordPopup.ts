import type { DictEntry, Token } from '../content/compiled'
import type { GrammarLink } from './dialogueParts'

function div(cls: string, text?: string): HTMLElement {
  const d = document.createElement('div')
  d.className = cls
  if (text !== undefined) d.textContent = text
  return d
}

export function showWordPopup(
  anchor: HTMLElement,
  token: Token,
  entry: DictEntry | undefined,
  grammarLinks: GrammarLink[],
  onAdd: () => void,
  onGrammar: (id: string) => void = () => {},
  /** An extra action button (the news screen's メモに追加). */
  extra?: { label: string; onClick: () => void },
): () => void {
  const pop = div('word-popup')
  pop.append(div('wp-surface', token.surface), div('wp-reading', token.reading))
  if (token.gloss !== undefined) pop.append(div('wp-sense', token.gloss))
  if (entry) {
    // The sense this text means (a quest's `senses:` pin) comes first; then up to two others.
    const i = token.sense ?? 0
    const pinned = entry.senses[i]
    const rest = entry.senses.filter((_, j) => j !== i)
    for (const s of [...(pinned ? [pinned] : []), ...rest].slice(0, 3)) pop.append(div('wp-sense', s.gloss.join('; ')))
    for (const k of entry.kanjiInfo) {
      pop.append(div('wp-kanji', `${k.literal}  ${k.meanings.join(', ')}  音 ${k.on.join('・')}  訓 ${k.kun.join('・')}`))
    }
  }
  for (const g of grammarLinks) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'wp-grammar'
    b.textContent = g.title
    b.addEventListener('click', () => {
      close()
      onGrammar(g.id)
    })
    pop.append(b)
  }
  if (extra) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'wp-grammar wp-extra'
    b.textContent = extra.label
    b.addEventListener('click', () => {
      extra.onClick()
      close()
    })
    pop.append(b)
  }
  const rect = anchor.getBoundingClientRect()
  pop.style.left = `${Math.max(8, rect.left)}px`
  pop.style.top = `${rect.bottom + 6}px`
  document.body.append(pop)
  const close = () => {
    document.removeEventListener('pointerdown', outside, true)
    pop.remove()
  }
  const outside = (e: Event) => {
    if (!pop.contains(e.target as Node)) close()
  }
  setTimeout(() => document.addEventListener('pointerdown', outside, true), 0)
  onAdd()
  return close
}
