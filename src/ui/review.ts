import { Rating, type Grade } from 'ts-fsrs'
import type { Settings } from '../save/storage'
import type { Srs, SrsItem } from '../srs/srs'
import { button, el } from './dialogueParts'
import { furiganaRule, renderRichText } from './richText'

const GRADES: { key: string; rating: Grade; label: string }[] = [
  { key: '1', rating: Rating.Again, label: 'もう一度' },
  { key: '2', rating: Rating.Hard, label: '難しい' },
  { key: '3', rating: Rating.Good, label: '正解' },
  { key: '4', rating: Rating.Easy, label: '簡単' },
]

/** Bedtime review: due cards (target furigana hidden, reveal, grade 1-4), or a recap of today's words. */
export class ReviewScreen {
  private reviewed = 0
  private done: (r: { reviewed: number }) => void = () => {}
  private revealed = false
  private queue: SrsItem[] = []
  private index = 0
  private onKey = (e: KeyboardEvent) => this.handleKey(e)

  constructor(
    private root: HTMLElement,
    private srs: Srs,
    private settings: Settings,
    private opts: { todayIds: string[]; vaultKnown?: ReadonlySet<string>; now?: () => Date; /** Called after each grade, so the caller can save it at once. */ onGrade?: (id: string) => void },
  ) {}

  /** Stops listening for keys without resolving (the app is being torn down). */
  dispose(): void {
    this.root.ownerDocument.removeEventListener('keydown', this.onKey)
  }

  open(): Promise<{ reviewed: number }> {
    this.queue = this.srs.due(this.opts.now?.() ?? new Date())
    return new Promise((resolve) => {
      this.done = resolve
      this.root.ownerDocument.addEventListener('keydown', this.onKey)
      this.render()
    })
  }

  private finish(): void {
    this.root.ownerDocument.removeEventListener('keydown', this.onKey)
    this.root.replaceChildren()
    this.done({ reviewed: this.reviewed })
  }

  private handleKey(e: KeyboardEvent): void {
    const card = this.queue[this.index]
    if (!card) {
      if (e.key === 'Enter') this.finish()
      return
    }
    if (!this.revealed) {
      if (e.key === ' ') {
        e.preventDefault()
        this.reveal()
      }
      return
    }
    const g = GRADES.find((x) => x.key === e.key)
    if (g) this.grade(card, g.rating)
  }

  private reveal(): void {
    this.revealed = true
    this.render()
  }

  private grade(card: SrsItem, rating: Grade): void {
    this.srs.grade(card.id, rating)
    this.opts.onGrade?.(card.id)
    this.reviewed++
    this.index++
    this.revealed = false
    if (this.index >= this.queue.length) this.renderEnd()
    else this.render()
  }

  private render(): void {
    const card = this.queue[this.index]
    if (!card) return this.renderEnd()
    const box = el('div', 'review')
    box.append(el('div', 'review-progress', `${this.index + 1} / ${this.queue.length}`))
    const target = card.id.replace(/^word:/, '')
    const rule = furiganaRule(this.settings, this.srs, this.opts.vaultKnown)
    const sentence = el('div', 'review-sentence')
    sentence.lang = 'ja'
    sentence.append(
      renderRichText(card.example.text, {
        playerName: this.settings.playerName,
        showRuby: (t) => (card.kind === 'word' && t.base === target ? false : rule(t)),
        highlightBase: card.kind === 'word' ? target : undefined,
      }),
    )
    box.append(sentence)
    if (!this.revealed) {
      box.append(button('next', 'こたえを見る', () => this.reveal()))
    } else {
      const ans = el('div', 'review-answer')
      ans.append(el('div', 'review-label', card.label))
      if (card.reading) ans.append(el('div', 'review-reading', card.reading))
      ans.append(el('div', 'review-meaning', card.meaning))
      const en = el('div', 'review-en', card.example.en)
      en.lang = 'en'
      ans.append(en)
      box.append(ans)
      const row = el('div', 'review-grades')
      for (const g of GRADES) row.append(button('option', `${g.key} ${g.label}`, () => this.grade(card, g.rating)))
      box.append(row)
    }
    this.root.replaceChildren(box)
  }

  private renderEnd(): void {
    const box = el('div', 'review')
    if (this.reviewed === 0) {
      const list = el('ul', 'review-recap')
      for (const id of this.opts.todayIds) {
        const it = this.srs.toJSON()[id]
        if (!it) continue
        const li = el('li')
        li.append(el('span', 'review-label', it.label))
        if (it.reading) li.append(el('span', 'review-reading', ` ${it.reading} `))
        li.append(el('span', 'review-meaning', it.meaning))
        list.append(li)
      }
      box.append(list)
    }
    box.append(el('div', 'review-goodnight', 'おやすみなさい'))
    box.append(button('next', 'つぎへ', () => this.finish()))
    this.root.replaceChildren(box)
  }
}
