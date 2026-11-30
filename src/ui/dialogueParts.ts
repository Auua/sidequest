import type { CompiledGrammar, CompiledHints, RichText } from '../content/compiled'
import { speak } from './tts'

/** Shared rendering context for one dialogue: furigana rule, player name, word taps, speaker names. */
export type PartsCtx = {
  rt: (rt: RichText, en: string) => HTMLElement
  plainRt: (rt: RichText) => HTMLElement
  speakerName: (speaker: string) => string
  playerName: string
  tts: boolean
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (text !== undefined) e.textContent = text
  return e
}

export function button(cls: string, text: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', cls, text)
  b.type = 'button'
  b.addEventListener('click', onClick)
  return b
}

export const nextButton = (onClick: () => void) => button('next', 'つぎへ', onClick)

/** What TTS should read: the sentence with the player's name substituted. */
export function speechText(rt: RichText, playerName: string): string {
  if (rt.tokens.length === 0) return rt.raw.replaceAll('{player}', playerName)
  return rt.tokens.map((t) => (t.pos === 'player' ? playerName : t.surface)).join('')
}

/** First letter of a display name for the avatar circle (店員 → 店, <店員> → 店). */
export function avatarGlyph(name: string): string {
  return /[\p{L}\p{N}]/u.exec(name)?.[0] ?? ''
}

/** A spoken/document line: optional speaker label (+ avatar circle), the text (word-tappable), and a 🔊 button when TTS is on. */
export function lineBlock(
  ctx: PartsCtx,
  o: { speaker?: string; text: RichText; en: string; style?: 'speech' | 'document'; cls?: string; avatar?: boolean },
): HTMLElement {
  const box = el('div', o.cls ?? 'line')
  if (o.speaker !== undefined) {
    const name = ctx.speakerName(o.speaker)
    box.append(el('div', 'speaker', name))
    const glyph = o.avatar ? avatarGlyph(name) : ''
    if (glyph) {
      const av = el('div', 'avatar', glyph)
      av.setAttribute('aria-hidden', 'true')
      box.append(av)
    }
  }
  const body = el('div', o.style === 'document' ? 'line-text doc' : 'line-text')
  body.lang = 'ja'
  body.append(ctx.rt(o.text, o.en))
  box.append(body)
  if (ctx.tts) {
    const b = button('tts', '🔊', () => speak(speechText(o.text, ctx.playerName)))
    b.setAttribute('aria-label', '読み上げ')
    box.append(b)
  }
  return box
}

/** The hint ladder up to `level`: 1 = simpler Japanese, 2 = note, 3 = English. */
export function hintsBlock(ctx: PartsCtx, hints: CompiledHints, level: number): HTMLElement {
  const box = el('div', 'hints')
  if (level >= 1) box.append(wrapRt('hint-ja', ctx.rt(hints.ja, hints.en)))
  if (level >= 2) box.append(wrapRt('hint-note', ctx.rt(hints.note, hints.en)))
  if (level >= 3) {
    const en = el('div', 'hint-en', hints.en)
    en.lang = 'en'
    box.append(en)
  }
  return box
}

function wrapRt(cls: string, rt: HTMLElement): HTMLElement {
  const d = el('div', cls)
  d.lang = 'ja'
  d.append(rt)
  return d
}

/**
 * A choice row. Not a <button>: its words are focusable/tappable (word popup) and interactive elements must not nest
 * inside a button. The row is a role=button container; taps on a word open the popup and never pick the choice.
 */
export function optionButton(ctx: PartsCtx, i: number, text: RichText, en: string, onClick: () => void): HTMLElement {
  const row = el('div', 'option')
  row.setAttribute('role', 'button')
  row.tabIndex = 0
  row.append(el('span', 'option-num', `${i + 1}`), ctx.rt(text, en))
  // A word token (role=button inside the row) handles its own click and Enter / Space.
  const onWord = (e: Event) => {
    const hit = e.target instanceof Element ? e.target.closest('[role="button"]') : null
    return hit !== null && hit !== row
  }
  row.addEventListener('click', (e) => {
    if (onWord(e)) return
    onClick()
  })
  row.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    if (e.target !== row) return
    e.preventDefault()
    onClick()
  })
  return row
}

export type GrammarLink = { id: string; title: string }

/** The grammar notes a node teaches (its `grammar:` teach ids), in order; shown as popup links. */
export function grammarLinksFor(grammar: CompiledGrammar, teachIds: string[]): GrammarLink[] {
  const out: GrammarLink[] = []
  for (const t of teachIds) {
    if (!t.startsWith('grammar:')) continue
    const id = t.slice('grammar:'.length)
    const g = Object.hasOwn(grammar, id) ? grammar[id] : undefined
    if (g) out.push({ id, title: g.title })
  }
  return out
}

/** Restartable shake animation for a wrong answer. */
export function shake(target: HTMLElement): void {
  target.classList.remove('shake')
  void target.offsetWidth // restart the animation
  target.classList.add('shake')
  target.addEventListener('animationend', () => target.classList.remove('shake'), { once: true })
}
