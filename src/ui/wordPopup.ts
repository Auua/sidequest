import type { DictEntry, Token } from '../content/compiled'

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
  grammarLinks: string[],
  onAdd: () => void,
): () => void {
  const pop = div('word-popup')
  pop.append(div('wp-surface', token.surface), div('wp-reading', token.reading))
  if (entry) {
    for (const s of entry.senses.slice(0, 3)) pop.append(div('wp-sense', s.gloss.join('; ')))
    for (const k of entry.kanjiInfo) {
      pop.append(div('wp-kanji', `${k.literal}  ${k.meanings.join(', ')}  音 ${k.on.join('・')}  訓 ${k.kun.join('・')}`))
    }
  }
  for (const g of grammarLinks) {
    const b = document.createElement('button')
    b.className = 'wp-grammar'
    b.textContent = g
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
