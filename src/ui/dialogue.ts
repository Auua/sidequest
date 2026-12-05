import type { CompiledGrammar, QuestDict, RichText, Token } from '../content/compiled'
import type { BODY_MAPS } from '../content/schema'
import type { QuestRunner, RunnerEvent, View } from '../engine/runner'
import type { Settings } from '../save/storage'
import type { Srs } from '../srs/srs'
import { renderBodyMap, renderRegionLabel } from './bodyMap'
import { button, el, grammarLinksFor, hintsBlock, lineBlock, nextButton, optionButton, shake, type PartsCtx } from './dialogueParts'
import { furiganaRule, renderRichText } from './richText'
import { showGrammarNote } from './grammarNote'
import { showWordPopup } from './wordPopup'

/** Longest typed answer accepted (the input's maxLength; submit also enforces it for programmatic values). */
const MAX_ANSWER = 100

export { speak } from './tts'

type BodyMap = (typeof BODY_MAPS)[number]
type Presentation = 'dialogue' | 'phone'
type Spoken = Exclude<View, { kind: 'feedback' } | { kind: 'end' }>

export type DialogueDeps = {
  srs: Srs
  settings: Settings
  dict: QuestDict
  grammar: CompiledGrammar
  /** Word bases the vault marks known, across the quests loaded this session: no furigana under `auto`. */
  vaultKnown?: ReadonlySet<string>
  onTeach: (e: RunnerEvent) => void
  onPractice?: (e: Extract<RunnerEvent, { type: 'practice' }>) => void
  onTapWord: (t: Token, sentence: RichText, en: string) => void
  /** Display name for a node's speaker (character id → name). Default: as written. */
  speakerName?: (speaker: string) => string
  /** A line node switched the scene's backdrop to this place id. */
  onBackdrop?: (placeId: string) => void
  /** Source of the static body SVGs. Default: fetch from public/assets/body. */
  loadSvg?: (map: BodyMap) => Promise<string>
}

const defaultLoadSvg = async (map: BodyMap): Promise<string> => {
  const res = await fetch(`${import.meta.env.BASE_URL}assets/body/${map}.svg`)
  if (!res.ok) throw new Error(`Failed to load ${map}.svg: ${res.status}`)
  return res.text()
}

const isTextField = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)

/** Drives a QuestRunner through the HTML dialogue layer (dialogue box or phone/LINE chat). */
export class DialogueController {
  private runner: QuestRunner | undefined
  private phone = false
  private frame: HTMLElement | undefined
  private log: HTMLElement | undefined
  private panel: HTMLElement | undefined
  private hintsEl: HTMLElement | undefined
  private finish: (() => void) | undefined
  private closePopup: (() => void) | undefined
  private closeNote: (() => void) | undefined
  /** Teach ids of the node being rendered; word popups opened from its texts link its grammar notes. */
  private nodeTeach: string[] = []
  /** Set while a correct body-map pick is labelled; Enter/つぎへ continues to the runner's next view. */
  private ack: (() => void) | undefined
  private lastBubbled: string | undefined
  private feedbackEn = false
  private composing = false
  private renderSeq = 0
  private readonly svgCache = new Map<BodyMap, string>()
  private readonly ctx: PartsCtx

  constructor(
    private readonly root: HTMLElement,
    private readonly deps: DialogueDeps,
  ) {
    const showRuby = furiganaRule(deps.settings, deps.srs, deps.vaultKnown)
    const playerName = deps.settings.playerName
    this.ctx = {
      rt: (rt, en) => {
        const teach = this.nodeTeach
        return renderRichText(rt, { playerName, showRuby, onWord: (t, anchor) => this.openWord(t, anchor, rt, en, teach) })
      },
      plainRt: (rt) => renderRichText(rt, { playerName, showRuby }),
      speakerName: deps.speakerName ?? ((s) => s),
      playerName,
      tts: deps.settings.tts,
    }
  }

  play(runner: QuestRunner, presentation: Presentation): Promise<void> {
    if (this.runner) throw new Error('DialogueController is already playing')
    this.runner = runner
    this.phone = presentation === 'phone'
    this.lastBubbled = undefined
    const frame = el('div', this.phone ? 'phone' : 'dialogue-box')
    if (this.phone) {
      this.log = el('div', 'phone-log')
      this.log.setAttribute('aria-live', 'polite')
      frame.append(this.log)
    }
    this.panel = el('div', 'dialogue-panel')
    if (!this.phone) this.panel.setAttribute('aria-live', 'polite')
    frame.append(this.panel)
    this.frame = frame
    this.root.append(frame)
    this.root.ownerDocument.addEventListener('keydown', this.onKey)
    return new Promise<void>((resolve) => {
      this.finish = resolve
      this.forward()
      this.render()
    })
  }

  // ── runner plumbing ──────────────────────────────────────────────────────────

  private get r(): QuestRunner {
    if (!this.runner) throw new Error('Not playing')
    return this.runner
  }

  private forward(): void {
    for (const e of this.r.drainEvents()) {
      if (e.type === 'practice') this.deps.onPractice?.(e)
      else this.deps.onTeach(e)
    }
  }

  /** Run a runner call, forward its events, and redraw. */
  private act(fn: (r: QuestRunner) => void): void {
    fn(this.r)
    this.forward()
    this.render()
  }

  private end(): void {
    this.root.ownerDocument.removeEventListener('keydown', this.onKey)
    this.closeWord()
    this.closeGrammar()
    this.frame?.remove()
    this.frame = this.log = this.panel = this.hintsEl = undefined
    this.runner = undefined
    this.ack = undefined
    const done = this.finish
    this.finish = undefined
    done?.()
  }

  // ── rendering ────────────────────────────────────────────────────────────────

  private render(): void {
    this.closeWord()
    this.closeGrammar()
    this.ack = undefined
    this.composing = false
    const seq = ++this.renderSeq
    const v = this.r.view()
    if (v.kind === 'end') return this.end()
    if (v.kind === 'line' && v.backdrop) this.deps.onBackdrop?.(v.backdrop)
    this.nodeTeach = 'nodeId' in v ? this.r.teachIdsOf(v.nodeId) : []
    const panel = this.panel!
    panel.replaceChildren()
    this.frame?.classList.remove('with-avatar')
    this.hintsEl = undefined
    if (v.kind === 'feedback') return this.renderFeedback(v.etiquette)
    this.feedbackEn = false

    const text = v.text
    if (text) {
      const opts = { ...(v.speaker !== undefined ? { speaker: v.speaker } : {}), text, en: v.hints.en, ...(v.kind === 'line' ? { style: v.style } : {}) }
      if (!this.phone) {
        panel.append(lineBlock(this.ctx, { ...opts, avatar: true }))
        // The text column is padded to clear the avatar circle only when there is one.
        this.frame?.classList.toggle('with-avatar', panel.querySelector('.avatar') !== null)
      } else if (this.lastBubbled !== v.nodeId) this.bubble(lineBlock(this.ctx, { ...opts, cls: 'bubble them' }))
    }
    this.lastBubbled = v.nodeId
    this.hintsEl = hintsBlock(this.ctx, v.hints, this.r.hintLevel())
    panel.append(this.hintsEl, button('hint', 'ヒント', () => this.hint()))

    switch (v.kind) {
      case 'line':
        panel.append(nextButton(() => this.act((r) => r.advance())))
        break
      case 'choice': {
        const list = el('div', 'options')
        v.options.forEach((o, i) => list.append(optionButton(this.ctx, i, o.text, o.en ?? v.hints.en, () => this.choose(i))))
        panel.append(list)
        break
      }
      case 'input':
        this.renderInput(v)
        break
      case 'point':
        this.renderPoint(v, seq)
        break
    }
  }

  private bubble(b: HTMLElement): void {
    this.log!.append(b)
    b.scrollIntoView?.({ block: 'end' })
  }

  private meBubble(content: HTMLElement | string): void {
    if (!this.phone) return
    const b = el('div', 'bubble me')
    b.append(content)
    this.bubble(b)
  }

  private refreshHints(v: Spoken): void {
    const fresh = hintsBlock(this.ctx, v.hints, this.r.hintLevel())
    this.hintsEl?.replaceWith(fresh)
    this.hintsEl = fresh
  }

  private renderFeedback(et: { ja: RichText; en: string }): void {
    const box = el('div', 'feedback')
    const ja = el('div', 'feedback-ja')
    ja.lang = 'ja'
    ja.append(this.ctx.rt(et.ja, et.en))
    box.append(ja)
    if (this.feedbackEn) {
      const en = el('div', 'feedback-en', et.en)
      en.lang = 'en'
      box.append(en)
    }
    this.panel!.append(box, nextButton(() => this.act((r) => r.advance())))
  }

  private choose(i: number): void {
    const v = this.r.view()
    if (v.kind !== 'choice' || !v.options[i]) return
    this.meBubble(this.ctx.plainRt(v.options[i].text))
    this.act((r) => r.choose(i))
  }

  private renderInput(v: Extract<View, { kind: 'input' }>): void {
    const panel = this.panel!
    if (v.revealed) {
      const rev = el('div', 'revealed')
      rev.lang = 'ja'
      rev.append(this.ctx.rt(v.revealed, v.hints.en))
      panel.append(rev, nextButton(() => this.act((r) => r.advance())))
    }
    const input = el('input', 'answer')
    input.type = 'text'
    input.lang = 'ja'
    input.autocomplete = 'off'
    input.spellcheck = false
    input.maxLength = MAX_ANSWER
    input.addEventListener('compositionstart', () => (this.composing = true))
    input.addEventListener('compositionend', () => (this.composing = false))
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return
      // IME: Enter confirms the conversion, not the answer. Chrome flags isComposing; Safari sends keyCode 229 after compositionend.
      if (e.isComposing || e.keyCode === 229 || this.composing) return
      e.preventDefault()
      answer()
    })
    // Once revealed, an empty answer moves on (the wrong answer is not put back, so it can't loop).
    const answer = () => {
      if (v.revealed && !input.value.trim()) this.act((r) => r.advance())
      else this.submit(input.value)
    }
    // Label wrapper draws the pill and the ▶ prompt (CSS); the input itself stays the answer element.
    const field = el('label', 'answer-field')
    field.append(input)
    // Same path as Enter; a click is never part of an IME composition, so no composition guard is needed.
    panel.append(field, button('submit', 'こたえる', answer))
    input.focus()
  }

  private submit(value: string): void {
    if (!value.trim() || value.length > MAX_ANSWER) return
    const { correct } = this.r.submit(value)
    this.forward()
    if (correct) this.meBubble(value)
    this.render()
    if (correct) return
    const input = this.panel?.querySelector<HTMLInputElement>('input.answer')
    if (!input) return
    const v = this.r.view()
    if (!(v.kind === 'input' && v.revealed)) input.value = value
    shake(input)
    input.focus()
  }

  private renderPoint(v: Extract<View, { kind: 'point' }>, seq: number): void {
    const wrap = el('div', 'body-wrap')
    const labels = el('div', 'region-labels')
    // The wrapper is fixed in the open area above the dialogue box; labels sit beside the figure.
    wrap.append(labels)
    this.panel!.append(wrap)
    const mount = (svgText: string) => {
      if (seq !== this.renderSeq) return
      const svg = renderBodyMap(svgText, (region) => this.pick(region, svg, labels))
      wrap.prepend(svg)
      if (v.revealed) {
        svg.querySelector(`[data-region="${v.revealed}"]`)?.classList.add('revealed')
        labels.append(renderRegionLabel(v.revealed))
        this.panel!.append(nextButton(() => this.act((r) => r.advance())))
      }
    }
    const cached = this.svgCache.get(v.map)
    if (cached !== undefined) return mount(cached)
    wrap.classList.add('loading')
    void (this.deps.loadSvg ?? defaultLoadSvg)(v.map).then(
      (text) => {
        this.svgCache.set(v.map, text)
        wrap.classList.remove('loading')
        mount(text)
      },
      (err: unknown) => {
        console.error(`Failed to load body map ${v.map}`, err)
        if (seq === this.renderSeq) wrap.textContent = '図を読み込めませんでした。'
      },
    )
  }

  private pick(region: string, svg: SVGSVGElement, labels: HTMLElement): void {
    if (this.ack || !this.runner) return
    const { correct } = this.r.submitPoint(region)
    this.forward()
    if (!correct) {
      this.render()
      const fig = this.panel?.querySelector<HTMLElement>('.body-wrap svg')
      if (fig) shake(fig)
      return
    }
    // Show the region's name before moving on; the runner has already advanced.
    svg.querySelector(`[data-region="${region}"]`)?.classList.add('correct')
    labels.append(renderRegionLabel(region))
    this.meBubble(renderRegionLabel(region))
    const go = () => this.render()
    this.ack = go
    this.panel!.querySelector('.hints')?.remove()
    this.panel!.querySelector('button.hint')?.remove()
    this.panel!.append(nextButton(go))
  }

  // ── word popup ───────────────────────────────────────────────────────────────

  private openWord(t: Token, anchor: HTMLElement, sentence: RichText, en: string, teachIds: string[]): void {
    this.closeWord()
    const entry = t.dictId !== undefined ? this.deps.dict[t.dictId] : undefined
    this.closePopup = showWordPopup(
      anchor,
      t,
      entry,
      grammarLinksFor(this.deps.grammar, teachIds),
      () => this.deps.onTapWord(t, sentence, en),
      (id) => this.openGrammar(id, anchor),
    )
  }

  private closeWord(): void {
    this.closePopup?.()
    this.closePopup = undefined
  }

  /** Opens a grammar note; its example words open word popups (entries from grammar-dict.json, merged into deps.dict). */
  private openGrammar(id: string, returnFocus: HTMLElement): void {
    this.closeWord()
    this.closeGrammar()
    const note = Object.hasOwn(this.deps.grammar, id) ? this.deps.grammar[id] : undefined
    if (!note) return
    const showRuby = furiganaRule(this.deps.settings, this.deps.srs, this.deps.vaultKnown)
    const playerName = this.deps.settings.playerName
    this.closeNote = showGrammarNote(note, {
      renderRt: (rt, en) => renderRichText(rt, { playerName, showRuby, onWord: (t, a) => this.openWord(t, a, rt, en, []) }),
      returnFocus,
    })
  }

  private closeGrammar(): void {
    const close = this.closeNote
    this.closeNote = undefined
    close?.()
  }

  // ── keys ─────────────────────────────────────────────────────────────────────

  private readonly onKey = (e: KeyboardEvent): void => {
    if (!this.runner) return
    if (e.key === 'Escape') {
      // Esc closes an open popup first, then a grammar note; otherwise it leaves the answer field so H / 1–9 work.
      if (this.closePopup) return this.closeWord()
      if (this.closeNote) return this.closeGrammar()
      if (isTextField(e.target)) (e.target as HTMLElement).blur()
      return
    }
    // A grammar note is modal: dialogue keys wait until it is closed (its own buttons still work).
    if (this.closeNote) return
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || isTextField(e.target)) return
    // Buttons and word tokens (role=button) handle their own Enter / Space.
    const onButton = e.target instanceof HTMLElement && (e.target.tagName === 'BUTTON' || e.target.getAttribute('role') === 'button')
    if (e.key === 'Enter' || e.key === ' ') {
      if (onButton) return // let the focused button's own click happen
      e.preventDefault()
      if (this.ack) return this.ack()
      const v = this.r.view()
      if (v.kind === 'line' || v.kind === 'feedback' || ((v.kind === 'input' || v.kind === 'point') && v.revealed !== undefined)) {
        this.act((r) => r.advance())
      }
      return
    }
    if (this.ack) return
    if (e.key === 'h' || e.key === 'H') return this.hint()
    if (/^[1-9]$/.test(e.key)) this.choose(Number(e.key) - 1)
  }

  private hint(): void {
    const v = this.r.view()
    if (v.kind === 'end') return
    if (v.kind === 'feedback') {
      this.feedbackEn = true
      return this.render()
    }
    this.r.requestHint()
    this.refreshHints(v)
  }
}
