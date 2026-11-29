// Build-time only (node): YAML source → compiled JSON. Do not import from browser code.
import type { IpadicFeatures, Tokenizer } from 'kuromoji'
import { hasPos, lookup, type DictIndex, type LookupOptions } from '../lang/dict'
import { normalizeAnswer } from '../lang/normalize'
import { tokenize } from '../lang/tokenizer'
import type {
  CompiledAnswer,
  CompiledDay,
  CompiledGrammar,
  CompiledHints,
  CompiledNode,
  CompiledQuest,
  Issue,
  QuestDict,
  RichText,
  Token,
} from './compiled'
import { checkQuest } from './issues'
import {
  BODY_REGIONS,
  matchesWhen,
  type CharactersSource,
  type DaySource,
  type GrammarSource,
  type HintsSource,
  type NodeSource,
  type Profile,
  type QuestSource,
} from './schema'

export type CompileCtx = {
  tokenizer: Tokenizer<IpadicFeatures>
  dict: DictIndex
  /** Tatoeba sentence id → text. */
  tatoeba: Map<string, string>
  grammarIds: Set<string>
  characters: CharactersSource
}

export type CompileResult = { quest: CompiledQuest; dict: QuestDict; issues: Issue[] }

/** An issue before it is tagged with the quest id and profile. */
export type NodeIssue = Omit<Issue, 'questId'>

// ── Variants ────────────────────────────────────────────────────────────────

const SPOKEN_FIELDS = ['speaker', 'text', 'source', 'hints', 'teach']
const VARIANT_FIELDS: Record<string, string[]> = {
  line: SPOKEN_FIELDS,
  input: [...SPOKEN_FIELDS, 'accept', 'branches'],
  point: [...SPOKEN_FIELDS, 'accept'],
  choice: [...SPOKEN_FIELDS, 'options'],
}
const REGIONS = new Set<string>(BODY_REGIONS)

/** Applies the first matching variant of each node (shallow field replace) and drops `variants`. */
export function resolveVariants(src: QuestSource, profile: Profile): { quest: QuestSource; issues: NodeIssue[] } {
  const issues: NodeIssue[] = []
  const nodes: Record<string, NodeSource> = {}
  for (const [nodeId, node] of Object.entries(src.nodes)) {
    if (!('variants' in node) || node.variants === undefined) {
      nodes[nodeId] = node
      continue
    }
    const { variants, ...base } = node
    const allowed = VARIANT_FIELDS[node.type] ?? []
    let chosen: Record<string, unknown> | undefined
    variants.forEach((v, i) => {
      const { when, ...fields } = v
      const ok: Record<string, unknown> = {}
      for (const [k, val] of Object.entries(fields)) {
        if (val === undefined) continue
        if (!allowed.includes(k)) {
          issues.push({ level: 'error', nodeId, message: `variant field "${k}" (variants[${i}]) is not allowed on a ${node.type} node` })
        } else if (node.type === 'point' && k === 'accept' && !(val as string[]).every((r) => REGIONS.has(r))) {
          issues.push({ level: 'error', nodeId, message: `variant field "accept" (variants[${i}]) must list body-region ids` })
        } else ok[k] = val
      }
      if (chosen === undefined && matchesWhen(when, profile)) chosen = ok
    })
    nodes[nodeId] = { ...base, ...chosen } as NodeSource
  }
  return { quest: { ...src, nodes }, issues }
}

// ── Rich text ──────────────────────────────────────────────────────────────

const PLAYER = '{player}'
const playerToken = (): Token => ({ surface: PLAYER, reading: '', base: PLAYER, pos: 'player', posDetail: '', content: false, ruby: [] })
const PREFIX_ONLY: LookupOptions = { filter: (w) => hasPos(w, 'pref') }

class TextCompiler {
  readonly dict: QuestDict = {}
  constructor(private ctx: CompileCtx, private readings: Record<string, string>) {}

  tokens(text: string): Token[] {
    const out: Token[] = []
    text.split(PLAYER).forEach((piece, i) => {
      if (i > 0) out.push(playerToken())
      if (piece) out.push(...tokenize(this.ctx.tokenizer, piece, this.readings).map((t) => this.attach(t)))
    })
    return out
  }

  rich(text: string): RichText {
    return { raw: text, tokens: this.tokens(text) }
  }

  hints(h: HintsSource): CompiledHints {
    return { ja: this.rich(h.ja), note: this.rich(h.note), en: h.en }
  }

  answer(raw: string): CompiledAnswer {
    const tokens = this.tokens(raw)
    return { raw, norm: normalizeAnswer(raw), readingNorm: normalizeAnswer(tokens.map((t) => t.reading).join('')), tokens }
  }

  /** Links a content token to its JMdict entry. Prefixes (接頭詞) only link to `pref` entries, so ご never becomes 五. */
  private attach(t: Token): Token {
    if (!t.content) return t
    const opts = t.pos === '接頭詞' ? PREFIX_ONLY : {}
    const e = lookup(this.ctx.dict, t.base, t.reading, opts) ?? (t.surface !== t.base ? lookup(this.ctx.dict, t.surface, t.reading, opts) : undefined)
    if (!e) return t
    this.dict[e.id] = e
    return { ...t, dictId: e.id }
  }
}

// ── Quests ─────────────────────────────────────────────────────────────────

function compileNode(n: NodeSource, tc: TextCompiler): CompiledNode {
  if (n.type === 'branch' || n.type === 'end') return n
  const teach = n.teach ?? { words: [], grammar: [] }
  const spoken = {
    ...(n.speaker !== undefined && { speaker: n.speaker }),
    source: n.source,
    hints: tc.hints(n.hints),
    teachIds: [...teach.words.map((w) => `word:${w}`), ...teach.grammar.map((g) => `grammar:${g}`)],
    ...(n.effects !== undefined && { effects: n.effects }),
  }
  switch (n.type) {
    case 'line':
      return { type: 'line', ...spoken, style: n.style, text: tc.rich(n.text), next: n.next }
    case 'input':
      return {
        type: 'input',
        ...spoken,
        text: tc.rich(n.text),
        accept: n.accept.map((a) => tc.answer(a)),
        next: n.next,
        ...(n.branches !== undefined && { branches: n.branches.map((b) => ({ accept: b.accept.map((a) => tc.answer(a)), next: b.next })) }),
      }
    case 'point':
      return { type: 'point', ...spoken, map: n.map, text: tc.rich(n.text), accept: [...n.accept], next: n.next }
    case 'choice':
      return {
        type: 'choice',
        ...spoken,
        ...(n.text !== undefined && { text: tc.rich(n.text) }),
        options: n.options.map((o) => ({
          text: tc.rich(o.text),
          ...(o.en !== undefined && { en: o.en }),
          next: o.next,
          ...(o.effects !== undefined && { effects: o.effects }),
          ...(o.etiquette !== undefined && { etiquette: { ja: tc.rich(o.etiquette.ja), en: o.etiquette.en } }),
        })),
      }
  }
}

/** Compiles one quest for one profile. Every issue is prefixed with `[<profile>] `. */
export function compileQuest(src: QuestSource, ctx: CompileCtx, profile: Profile): CompileResult {
  const { quest: resolved, issues: variantIssues } = resolveVariants(src, profile)
  const tc = new TextCompiler(ctx, resolved.readings)
  const nodes: Record<string, CompiledNode> = {}
  for (const [id, n] of Object.entries(resolved.nodes)) nodes[id] = compileNode(n, tc)
  const quest: CompiledQuest = {
    id: src.id,
    title: src.title,
    review: src.review,
    presentation: src.presentation,
    profiles: src.profiles,
    readings: src.readings,
    start: src.start,
    profile,
    nodes,
  }
  const issues = [...variantIssues, ...checkQuest(resolved, quest, ctx)].map((i) => ({
    ...i,
    questId: src.id,
    message: `[${profile}] ${i.message}`,
  }))
  return { quest, dict: tc.dict, issues }
}

// ── Days and grammar ───────────────────────────────────────────────────────

/** Adds each quest slot's `profiles` (unknown quests get none; `checkDay` reports them). */
export function compileDay(day: DaySource, questProfiles: Map<string, Profile[]>): CompiledDay {
  return {
    ...day,
    slots: day.slots.map((s) => ('quest' in s ? { ...s, profiles: questProfiles.get(s.quest) ?? [] } : s)),
  }
}

/** Compiles grammar notes; `dict` holds the JMdict entries their example tokens link to (shipped as grammar-dict.json). */
export function compileGrammar(notes: GrammarSource[], ctx: CompileCtx): { grammar: CompiledGrammar; dict: QuestDict } {
  const grammar: CompiledGrammar = {}
  const tc = new TextCompiler(ctx, {})
  for (const g of notes) grammar[g.id] = { ...g, exampleTexts: g.examples.map((e) => tc.rich(e.ja)) }
  return { grammar, dict: tc.dict }
}
