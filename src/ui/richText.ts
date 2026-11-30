import type { RichText, Token } from '../content/compiled'
import type { Settings } from '../save/storage'
import type { Srs } from '../srs/srs'

export type RichTextOpts = {
  playerName: string
  showRuby: (t: Token) => boolean
  onWord?: (t: Token, el: HTMLElement) => void
  highlightBase?: string
}

export function renderRichText(rt: RichText, opts: RichTextOpts): HTMLElement {
  const root = document.createElement('span')
  root.className = 'rt'
  for (const t of rt.tokens) {
    const el = document.createElement('span')
    if (t.pos === 'player') {
      el.className = 'player'
      el.textContent = opts.playerName
      root.append(el)
      continue
    }
    const ruby = opts.showRuby(t)
    const segs = t.ruby.length ? t.ruby : [{ text: t.surface }]
    for (const seg of segs) {
      if (seg.rt && ruby) {
        const r = document.createElement('ruby')
        r.append(document.createTextNode(seg.text))
        const rtEl = document.createElement('rt')
        rtEl.textContent = seg.rt
        r.append(rtEl)
        el.append(r)
      } else {
        el.append(document.createTextNode(seg.text))
      }
    }
    if (t.content) {
      el.classList.add('word')
      el.dataset['base'] = t.base
      if (opts.highlightBase !== undefined && t.base === opts.highlightBase) el.classList.add('hl')
      const onWord = opts.onWord
      if (onWord) {
        // Keyboard reachable: Tab to a word, Enter / Space opens its popup.
        el.tabIndex = 0
        el.setAttribute('role', 'button')
        el.addEventListener('click', () => onWord(t, el))
        el.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          onWord(t, el)
        })
      }
    }
    root.append(el)
  }
  return root
}

export function furiganaRule(settings: Settings, srs: Srs, vaultKnown?: ReadonlySet<string>): (t: Token) => boolean {
  if (settings.furigana === 'always') return () => true
  if (settings.furigana === 'never') return () => false
  return (t) => !srs.isKnown('word:' + t.base) && !vaultKnown?.has(t.base)
}
