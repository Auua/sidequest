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
}

const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']

/** 1 → 一, 12 → 十二, 30 → 三十 (enough for day counts). */
export function kanjiNumber(n: number): string {
  if (n < 1 || n >= 100 || !Number.isInteger(n)) return String(n)
  const tens = Math.floor(n / 10)
  const ones = n % 10
  return (tens === 0 ? '' : tens === 1 ? '十' : `${DIGITS[tens]}十`) + DIGITS[ones]
}

export const dayLabel = (day: number, time?: string): string => `${kanjiNumber(day)}日目${time ? `・${time}` : ''}`

const BADGE: Record<CompiledQuest['review'], string> = { unreviewed: '未確認', 'ai-checked': 'AI確認済', 'human-reviewed': '確認済' }
const FURIGANA: { value: Settings['furigana']; label: string }[] = [
  { value: 'auto', label: '自動' },
  { value: 'always', label: '常に' },
  { value: 'never', label: 'なし' },
]

const isTextField = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)

/** Day/time label, plus the Q menu: quest log, settings and 日記 (day-log replay). */
export class Hud {
  private readonly label: HTMLElement
  private panel: HTMLElement | undefined
  private entries: QuestLogEntry[] = []
  private openSeq = 0

  constructor(
    private readonly root: HTMLElement,
    private readonly deps: HudDeps,
  ) {
    const bar = el('div', 'hud-bar')
    this.label = el('div', 'hud-label')
    const menu = button('hud-menu', 'メニュー', () => this.toggle())
    menu.title = 'Q'
    bar.append(this.label, menu)
    root.append(bar)
    root.ownerDocument.addEventListener('keydown', this.onKey)
  }

  setStatus(text: string): void {
    this.label.textContent = text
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
    this.root.append(this.panel)
    this.deps.onOpen()
    const entries = await this.deps.questLog()
    if (seq !== this.openSeq || !this.panel) return
    this.entries = entries
    this.render()
  }

  close(): void {
    if (!this.panel) return
    this.openSeq++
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
    p.append(diary, button('next', 'とじる', () => this.close()))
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
