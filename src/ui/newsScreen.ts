// The news screen: today's article (tappable words) beside a notes column of picked words. Text via textContent only.
import type { CompiledNews, QuestDict, RichText, Token } from '../content/compiled'
import type { Settings } from '../save/storage'
import { srsItemFor } from '../srs/items'
import type { Srs } from '../srs/srs'
import { button, el } from './dialogueParts'
import { furiganaRule, renderRichText } from './richText'
import { showWordPopup } from './wordPopup'

export type NewsDeps = {
  news: CompiledNews
  dict: QuestDict
  settings: Settings
  srs: Srs
  vaultKnown: ReadonlySet<string>
  /** Bases already in the notes (from the save). */
  picks: string[]
  onPick(base: string, sentence: RichText): void
  onUnpick(base: string): void
  onClose(): void
}

type Note = { base: string; label: string; reading: string; meaning: string }

export class NewsScreen {
  private readonly notes: Note[] = []
  private list: HTMLElement | undefined
  private closePopup: (() => void) | undefined

  constructor(
    private readonly root: HTMLElement,
    private readonly deps: NewsDeps,
  ) {
    for (const base of deps.picks) this.addNote(base)
  }

  private findToken(base: string): { token: Token; sentence: RichText } | undefined {
    for (const sentence of [this.deps.news.headline, ...this.deps.news.sentences]) {
      const token = sentence.tokens.find((t) => t.content && t.base === base)
      if (token) return { token, sentence }
    }
    return undefined
  }

  /** Adds a note row; false when the base is already listed or does not occur in the article. */
  private addNote(base: string): boolean {
    if (this.notes.some((n) => n.base === base)) return false
    const found = this.findToken(base)
    if (!found) return false
    const item = srsItemFor(`word:${base}`, { sentence: found.sentence, en: this.deps.news.en, questId: this.deps.news.id, dict: this.deps.dict, grammar: {} }, found.token)
    this.notes.push({ base, label: item?.label ?? base, reading: item?.reading ?? '', meaning: item?.meaning ?? '' })
    return true
  }

  open(): Promise<void> {
    return new Promise((resolve) => {
      const { deps } = this
      const showRuby = furiganaRule(deps.settings, deps.srs, deps.vaultKnown)
      const playerName = deps.settings.playerName
      const screen = el('div', 'news-screen')
      screen.setAttribute('role', 'dialog')
      screen.setAttribute('aria-modal', 'true')
      screen.setAttribute('aria-label', '今日のニュース')
      screen.lang = 'ja'
      screen.tabIndex = -1

      const onWord = (t: Token, anchor: HTMLElement, sentence: RichText): void => {
        this.closePopup?.()
        const entry = t.dictId !== undefined ? deps.dict[t.dictId] : undefined
        this.closePopup = showWordPopup(anchor, t, entry, [], () => {}, () => {}, {
          label: 'メモに追加',
          onClick: () => {
            if (!this.addNote(t.base)) return
            deps.onPick(t.base, sentence)
            this.renderNotes()
          },
        })
      }
      const rt = (s: RichText): HTMLElement => renderRichText(s, { playerName, showRuby, onWord: (t, a) => onWord(t, a, s) })

      const article = el('div', 'news-article')
      const head = el('h2', 'news-headline')
      head.append(rt(deps.news.headline))
      article.append(head)
      for (const s of deps.news.sentences) {
        const p = el('p', 'news-sentence')
        p.append(rt(s))
        article.append(p)
      }

      const side = el('div', 'news-notes')
      side.append(el('h3', 'news-notes-title', 'メモ'))
      this.list = el('ul', 'news-notes-list')
      side.append(this.list)
      this.renderNotes()

      const onKey = (e: KeyboardEvent): void => {
        if (e.key === 'Escape') finish()
      }
      const finish = (): void => {
        this.root.ownerDocument.removeEventListener('keydown', onKey)
        this.closePopup?.()
        this.closePopup = undefined
        screen.remove()
        deps.onClose()
        resolve()
      }
      this.root.ownerDocument.addEventListener('keydown', onKey)
      const close = button('next', 'とじる', finish)
      screen.append(article, side, close)
      this.root.append(screen)
      screen.focus()
    })
  }

  private renderNotes(): void {
    const list = this.list
    if (!list) return
    list.replaceChildren()
    if (this.notes.length === 0) list.append(el('li', 'news-note-empty', '気になる言葉をタップしてね'))
    for (const n of this.notes) {
      const li = el('li', 'news-note')
      li.append(el('span', 'news-note-text', [n.label, n.reading, n.meaning].filter((x) => x !== '').join(' · ')))
      const x = button('ql-choice', '×', () => {
        const i = this.notes.findIndex((m) => m.base === n.base)
        if (i >= 0) this.notes.splice(i, 1)
        this.deps.onUnpick(n.base)
        this.renderNotes()
      })
      x.setAttribute('aria-label', `${n.label}をメモから消す`)
      li.append(x)
      list.append(li)
    }
  }
}
