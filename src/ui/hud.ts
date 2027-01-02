import type { CompiledQuest } from '../content/compiled'
import type { DayLogEntry } from '../engine/story'
import type { Settings } from '../save/storage'
import { button, el } from './dialogueParts'
import { profileForm, type ProfileChoice } from './newGame'

export type QuestLogEntry = { title: string; done: boolean; review?: CompiledQuest['review'] }

export type HudDeps = {
  settings: () => Settings
  dayLog: () => DayLogEntry[]
  questLog: () => Promise<QuestLogEntry[]>
  /** False while a quest or review is on screen. */
  canOpen: () => boolean
  onOpen: () => void
  onClose: () => void
  onSettings: (patch: Partial<Settings>) => void
  onProfile: (c: ProfileChoice) => void
  onReplay: (day: number) => void
  onNews: () => void
  /** The 続ける button: start the pending no-walk slot. */
  onContinue: () => void
  /** Builds and downloads the vault export; 'empty' when nothing is new. */
  onExport: () => Promise<'done' | 'empty'>
}

const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']

/** 1 → 一, 12 → 十二, 30 → 三十 (enough for day counts). */
export function kanjiNumber(n: number): string {
  if (n < 1 || n >= 100 || !Number.isInteger(n)) return String(n)
  const tens = Math.floor(n / 10)
  const ones = n % 10
  return (tens === 0 ? '' : tens === 1 ? '十' : `${DIGITS[tens]}十`) + DIGITS[ones]
}

export const dayLabel = (day: number, time?: string, weekday?: string, place?: string): string =>
  `${kanjiNumber(day)}日目${weekday ? `（${weekday}）` : ''}${time ? `・${time}` : ''}${place ? ` ・ ${place}` : ''}`

const BADGE: Record<CompiledQuest['review'], string> = { unreviewed: '未確認', 'ai-checked': 'AI確認済', 'human-reviewed': '確認済' }
const FURIGANA: { value: Settings['furigana']; label: string }[] = [
  { value: 'auto', label: '自動' },
  { value: 'always', label: '常に' },
  { value: 'never', label: 'なし' },
]

const SVG_NS = 'http://www.w3.org/2000/svg'
const SUN = ['M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4']
const MOON = ['M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z']

/** Sun for 朝/昼, moon for 夕方/夜: a stroke icon in the yellow circle of the day badge. */
function timeIcon(night: boolean): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2.4')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  if (!night) {
    const c = document.createElementNS(SVG_NS, 'circle')
    c.setAttribute('cx', '12')
    c.setAttribute('cy', '12')
    c.setAttribute('r', '4')
    svg.append(c)
  }
  for (const d of night ? MOON : SUN) {
    const p = document.createElementNS(SVG_NS, 'path')
    p.setAttribute('d', d)
    svg.append(p)
  }
  return svg
}

const isTextField = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)

/** Day/time label, plus the Q menu: quest log, settings and 日記 (day-log replay). */
export class Hud {
  private readonly label: HTMLElement
  private readonly icon: HTMLElement
  private readonly labelText: HTMLElement
  private readonly newsBtn: HTMLButtonElement
  private readonly continueBtn: HTMLButtonElement
  private panel: HTMLElement | undefined
  private entries: QuestLogEntry[] = []
  private openSeq = 0
  private exportNote = ''

  constructor(
    private readonly root: HTMLElement,
    private readonly deps: HudDeps,
  ) {
    const bar = el('div', 'hud-bar')
    this.label = el('div', 'hud-label')
    this.icon = el('span', 'hud-icon')
    this.labelText = el('span', 'hud-day')
    this.label.append(this.icon, this.labelText)
    const menu = button('hud-menu', 'メニュー', () => this.toggle())
    menu.title = 'Q'
    this.newsBtn = button('hud-news', '今日のニュース', () => this.deps.onNews())
    this.newsBtn.hidden = true
    this.continueBtn = button('hud-continue', '続ける', () => this.deps.onContinue())
    this.continueBtn.hidden = true
    bar.append(this.label, this.continueBtn, this.newsBtn, menu)
    root.append(bar)
    root.ownerDocument.addEventListener('keydown', this.onKey)
  }

  setStatus(text: string): void {
    this.labelText.textContent = text
    this.icon.replaceChildren(timeIcon(/夕|夜/.test(text)))
    this.label.classList.toggle('night', /夕|夜/.test(text))
  }

  /** Shows the 続ける button while a no-walk slot waits to start. */
  setContinue(visible: boolean): void {
    this.continueBtn.hidden = !visible
  }

  /** Shows the news button when today has news; a dot marks it unread. */
  setNews(available: boolean, read: boolean): void {
    this.newsBtn.hidden = !available
    this.newsBtn.classList.toggle('unread', available && !read)
    if (available && !read) this.newsBtn.setAttribute('aria-label', '今日のニュース（未読）')
    else this.newsBtn.removeAttribute('aria-label')
  }

  /** A Japanese message under the HUD bar that stays until closed (save problems, failed loads). */
  notify(text: string, role: 'status' | 'alert' = 'status'): void {
    const box = el('div', 'hud-notice')
    box.setAttribute('role', role)
    box.lang = 'ja'
    box.append(el('span', 'hud-notice-text', text), button('ql-choice', 'とじる', () => box.remove()))
    this.root.append(box)
  }

  get isOpen(): boolean {
    return this.panel !== undefined
  }

  dispose(): void {
    this.root.ownerDocument.removeEventListener('keydown', this.onKey)
    this.close()
    this.root.replaceChildren()
  }

  toggle(): void {
    if (this.isOpen) this.close()
    else void this.open()
  }

  async open(): Promise<void> {
    if (this.isOpen || !this.deps.canOpen()) return
    const seq = ++this.openSeq
    this.panel = el('div', 'quest-log')
    this.panel.setAttribute('role', 'dialog')
    this.panel.setAttribute('aria-modal', 'true')
    this.panel.setAttribute('aria-label', 'メニュー')
    this.panel.tabIndex = -1
    this.root.append(this.panel)
    this.panel.focus()
    this.deps.onOpen()
    const entries = await this.deps.questLog()
    if (seq !== this.openSeq || !this.panel) return
    this.entries = entries
    this.render()
  }

  close(): void {
    if (!this.panel) return
    this.openSeq++
    this.exportNote = ''
    this.panel.remove()
    this.panel = undefined
    this.deps.onClose()
  }

  private render(): void {
    const p = this.panel
    if (!p) return
    const s = this.deps.settings()
    p.replaceChildren(el('h2', 'ql-title', 'クエスト'))
    const list = el('ul', 'ql-list')
    for (const e of this.entries) {
      const li = el('li', e.done ? 'ql-item done' : 'ql-item')
      li.append(el('span', 'ql-check', e.done ? '✓' : '・'), el('span', 'ql-name', e.title))
      if (e.review) li.append(el('span', `ql-badge ${e.review}`, BADGE[e.review]))
      list.append(li)
    }
    if (this.entries.length === 0) list.append(el('li', 'ql-item', 'きょうのクエストはありません'))
    p.append(list)

    p.append(el('h2', 'ql-title', '設定'))
    const furi = el('div', 'ql-row')
    furi.append(el('span', 'ql-label', 'ふりがな'))
    for (const f of FURIGANA) {
      const b = button('ql-choice', f.label, () => this.change({ furigana: f.value }))
      b.setAttribute('aria-pressed', String(s.furigana === f.value))
      furi.append(b)
    }
    const tts = button('ql-choice', `読み上げ：${s.tts ? 'オン' : 'オフ'}`, () => this.change({ tts: !s.tts }))
    tts.setAttribute('aria-pressed', String(s.tts))
    p.append(furi, tts, profileForm(s, '保存', (c) => this.deps.onProfile(c)))

    p.append(el('h2', 'ql-title', '日記'))
    const diary = el('ul', 'ql-diary')
    for (const d of this.deps.dayLog()) {
      const li = el('li', 'ql-item')
      li.append(
        el('span', 'ql-name', dayLabel(d.day)),
        button('ql-choice', 'もう一度', () => {
          this.close()
          this.deps.onReplay(d.day)
        }),
      )
      diary.append(li)
    }
    if (this.deps.dayLog().length === 0) diary.append(el('li', 'ql-item', 'まだありません'))
    p.append(diary)

    p.append(el('h2', 'ql-title', '学習ノート'))
    const note = el('div', 'ql-note', this.exportNote)
    note.setAttribute('role', 'status')
    note.lang = 'ja'
    p.append(button('ql-choice', '学習ノートに書き出す', () => void this.exportNow()), note)
    p.append(button('next', 'とじる', () => this.close()))
  }

  private async exportNow(): Promise<void> {
    const seq = this.openSeq
    let result: 'done' | 'empty'
    try {
      result = await this.deps.onExport()
    } catch (e) {
      console.error(e)
      if (seq !== this.openSeq) return // the panel was closed meanwhile
      this.exportNote = '書き出せませんでした'
      this.render()
      return
    }
    if (seq !== this.openSeq) return
    this.exportNote = result === 'empty' ? '書き出す新しい記録はありません' : '書き出しました'
    this.render()
  }

  private change(patch: Partial<Settings>): void {
    this.deps.onSettings(patch)
    this.render()
  }

  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || isTextField(e.target)) return
    if (e.key === 'Escape' && this.isOpen) return this.close()
    if (e.key === 'q' || e.key === 'Q') this.toggle()
  }
}
