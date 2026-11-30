import type { CompiledGrammar, RichText } from '../content/compiled'
import { button, el } from './dialogueParts'

type Note = CompiledGrammar[string]

/**
 * A grammar note over the dialogue: title, explanation (ja), English, and examples whose words are tappable.
 * Focus moves to the close button and returns to `returnFocus` on close. Text only (no innerHTML).
 */
export function showGrammarNote(
  note: Note,
  opts: { renderRt: (rt: RichText, en: string) => HTMLElement; returnFocus?: HTMLElement | null },
): () => void {
  const box = el('div', 'grammar-note')
  box.setAttribute('role', 'dialog')
  box.setAttribute('aria-modal', 'true')
  box.setAttribute('aria-label', note.title)
  const title = el('h2', 'gn-title', note.title)
  title.lang = 'ja'
  const ja = el('p', 'gn-ja', note.ja)
  ja.lang = 'ja'
  const en = el('p', 'gn-en', note.en)
  en.lang = 'en'
  box.append(title, ja, en)
  if (note.examples.length > 0) {
    const list = el('ul', 'gn-examples')
    note.examples.forEach((ex, i) => {
      const li = el('li')
      const rt = note.exampleTexts[i]
      const jaEl = el('div', 'gn-ex-ja')
      jaEl.lang = 'ja'
      if (rt) jaEl.append(opts.renderRt(rt, ex.en))
      else jaEl.textContent = ex.ja
      const enEl = el('div', 'gn-ex-en', ex.en)
      enEl.lang = 'en'
      li.append(jaEl, enEl)
      list.append(li)
    })
    box.append(list)
  }
  let closed = false
  const close = (): void => {
    if (closed) return
    closed = true
    box.remove()
    opts.returnFocus?.focus()
  }
  const closeBtn = button('next gn-close', 'とじる', close)
  box.append(closeBtn)
  document.body.append(box)
  closeBtn.focus()
  return close
}
