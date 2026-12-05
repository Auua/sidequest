import type { CompiledHints, CompiledNode, CompiledQuest, RichText } from '../content/compiled'
import type { ConditionSource, EffectsSource } from '../content/schema'
import { matchAnswer } from '../lang/normalize'
import type { StoryState } from './story'

export type View =
  | { kind: 'line'; nodeId: string; speaker?: string; style: 'speech' | 'document'; backdrop?: string; text: RichText; hints: CompiledHints }
  | { kind: 'choice'; nodeId: string; speaker?: string; text?: RichText; hints: CompiledHints; options: { text: RichText; en?: string }[] }
  | { kind: 'input'; nodeId: string; speaker?: string; text: RichText; hints: CompiledHints; revealed?: RichText }
  | { kind: 'point'; nodeId: string; speaker?: string; map: 'body-front' | 'body-back'; text: RichText; hints: CompiledHints; revealed?: string }
  | { kind: 'feedback'; etiquette: { ja: RichText; en: string } }
  | { kind: 'end' }

export type RunnerEvent =
  | { type: 'teach'; ids: string[]; sentence: RichText; en: string; questId: string }
  | { type: 'practice'; kind: 'wrong' | 'hint'; ids: string[]; questId: string; sentence: RichText; en: string }

type Level = 0 | 1 | 2 | 3
const REVEAL_AFTER = 4

function holds(c: ConditionSource, s: StoryState): boolean {
  if ('flag' in c) return s.flags[c.flag] === c.equals
  return (s.relationships[c.relationship] ?? 0) >= c.gte
}

export class QuestRunner {
  readonly state: StoryState
  private nodeId = ''
  private hint: Level = 0
  private misses = 0
  private pendingNext: string | undefined
  private feedback: { ja: RichText; en: string } | undefined
  private events: RunnerEvent[] = []

  constructor(
    private readonly quest: CompiledQuest,
    state: StoryState,
  ) {
    this.state = structuredClone(state)
    this.enter(quest.start)
  }

  /** The pre-expanded teach ids of a node (`word:…`, `grammar:…`); [] for unknown, branch and end nodes. */
  teachIdsOf(nodeId: string): string[] {
    const n = this.quest.nodes[nodeId]
    return n && 'teachIds' in n ? [...n.teachIds] : []
  }

  private node(): CompiledNode {
    const n = this.quest.nodes[this.nodeId]
    if (!n) throw new Error(`Unknown node ${this.nodeId}`)
    return n
  }

  private applyEffects(e: EffectsSource | undefined): void {
    if (!e) return
    for (const [k, v] of Object.entries(e.flags ?? {})) this.state.flags[k] = v
    for (const [k, d] of Object.entries(e.relationships ?? {})) this.state.relationships[k] = (this.state.relationships[k] ?? 0) + d
  }

  private enter(id: string): void {
    let cur = id
    // branches resolve immediately (bounded to guard against authored cycles)
    for (let i = 0; i < 1000; i++) {
      const n = this.quest.nodes[cur]
      if (!n) throw new Error(`Unknown node ${cur}`)
      if (n.type !== 'branch') break
      cur = holds(n.if, this.state) ? n.then : n.else
    }
    this.nodeId = cur
    this.hint = 0
    this.misses = 0
    this.pendingNext = undefined
    this.feedback = undefined
    const n = this.node()
    if (n.type === 'branch') throw new Error('Branch cycle detected')
    if (n.type === 'end') return
    this.applyEffects(n.effects)
    if (n.teachIds.length > 0) {
      for (const t of n.teachIds) if (!this.state.taughtToday.includes(t)) this.state.taughtToday.push(t)
      this.events.push({
        type: 'teach',
        ids: [...n.teachIds],
        sentence: n.text ?? { raw: '', tokens: [] },
        en: n.hints.en,
        questId: this.quest.id,
      })
    }
  }

  view(): View {
    if (this.feedback) return { kind: 'feedback', etiquette: this.feedback }
    const n = this.node()
    const base = (): { nodeId: string; speaker?: string } => (n.type === 'end' || n.type === 'branch' ? { nodeId: this.nodeId } : n.speaker === undefined ? { nodeId: this.nodeId } : { nodeId: this.nodeId, speaker: n.speaker })
    switch (n.type) {
      case 'line':
        return { kind: 'line', ...base(), style: n.style, ...(n.backdrop ? { backdrop: n.backdrop } : {}), text: n.text, hints: n.hints }
      case 'choice':
        return {
          kind: 'choice',
          ...base(),
          ...(n.text ? { text: n.text } : {}),
          hints: n.hints,
          options: n.options.map((o) => ({ text: o.text, ...(o.en !== undefined ? { en: o.en } : {}) })),
        }
      case 'input': {
        const first = n.accept[0]
        const v: View = { kind: 'input', ...base(), text: n.text, hints: n.hints }
        if (this.misses >= REVEAL_AFTER && first) v.revealed = { raw: first.raw, tokens: first.tokens }
        return v
      }
      case 'point': {
        const v: View = { kind: 'point', ...base(), map: n.map, text: n.text, hints: n.hints }
        if (this.misses >= REVEAL_AFTER && n.accept[0] !== undefined) v.revealed = n.accept[0]
        return v
      }
      default:
        return { kind: 'end' }
    }
  }

  hintLevel(): Level {
    return this.hint
  }

  requestHint(): Level {
    if (this.hint < 3) {
      this.hint = (this.hint + 1) as Level
      this.practice('hint')
    }
    return this.hint
  }

  /** Records a stumble on the current node's teach items (no event when it teaches nothing). */
  private practice(kind: 'wrong' | 'hint'): void {
    const n = this.node()
    if (!('teachIds' in n) || n.teachIds.length === 0) return
    this.events.push({ type: 'practice', kind, ids: [...n.teachIds], questId: this.quest.id, sentence: n.text ?? { raw: '', tokens: [] }, en: n.hints.en })
  }

  advance(): void {
    if (this.feedback) {
      const next = this.pendingNext
      if (next === undefined) throw new Error('No next node')
      this.enter(next)
      return
    }
    const n = this.node()
    if (n.type === 'line') return this.enter(n.next)
    if ((n.type === 'input' || n.type === 'point') && this.misses >= REVEAL_AFTER) return this.enter(n.next)
    throw new Error(`Cannot advance from a ${n.type} node`)
  }

  choose(i: number): void {
    const n = this.node()
    if (n.type !== 'choice' || this.feedback) throw new Error('Not at a choice')
    const o = n.options[i]
    if (!o) throw new Error(`No option ${i}`)
    this.applyEffects(o.effects)
    if (o.etiquette) {
      this.feedback = o.etiquette
      this.pendingNext = o.next
    } else this.enter(o.next)
  }

  private miss(): { correct: false } {
    this.misses++
    this.practice('wrong')
    this.hint = Math.max(this.hint, Math.min(3, this.misses)) as Level
    return { correct: false }
  }

  submit(text: string): { correct: boolean } {
    const n = this.node()
    if (n.type !== 'input' || this.feedback) throw new Error('Not at an input')
    const next = matchAnswer(text, n.accept) ? n.next : n.branches?.find((b) => matchAnswer(text, b.accept))?.next
    if (next !== undefined) {
      this.enter(next)
      return { correct: true }
    }
    return this.miss()
  }

  submitPoint(region: string): { correct: boolean } {
    const n = this.node()
    if (n.type !== 'point' || this.feedback) throw new Error('Not at a point node')
    if (n.accept.includes(region)) {
      this.enter(n.next)
      return { correct: true }
    }
    return this.miss()
  }

  drainEvents(): RunnerEvent[] {
    const e = this.events
    this.events = []
    return e
  }
}
