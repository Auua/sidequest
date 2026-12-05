import type { AcceptedAnswer } from '../lang/normalize'
import type { AcceptEntry, ConditionSource, DaySource, EffectsSource, GrammarSource, Profile, QuestSource } from './schema'

export type RubySeg = { text: string; rt?: string }

export type Token = {
  surface: string
  /** hiragana */
  reading: string
  base: string
  pos: string
  posDetail: string
  content: boolean
  ruby: RubySeg[]
  dictId?: string
  /** Index into the entry's senses that this text means (a `senses:` pin); default 0. */
  sense?: number
  /** Authored meaning (a `senses:` gloss pin) for a word without a dictionary entry. */
  gloss?: string
  /** Hiragana or katakana of the dictionary form, when it is not the entry's first kana (or there is no entry). */
  baseReading?: string
}

export type RichText = { raw: string; tokens: Token[] }

export type KanjiInfo = { literal: string; meanings: string[]; on: string[]; kun: string[]; jlpt?: number }

export type DictEntry = {
  id: string
  kanji: string[]
  kana: string[]
  senses: { pos: string[]; gloss: string[] }[]
  kanjiInfo: KanjiInfo[]
}

export type QuestDict = Record<string, DictEntry>

// ── Compiled content (build output, loaded by the browser) ───────────────────

export type CompiledHints = { ja: RichText; note: RichText; en: string }

/** An accepted typed answer; `tokens` lets the runner reveal it as RichText. */
export type CompiledAnswer = AcceptedAnswer & { tokens: Token[] }

type Spoken = {
  speaker?: string
  source: string
  hints: CompiledHints
  /** Pre-expanded teach ids: `word:<base>`, `grammar:<id>`. */
  teachIds: string[]
  effects?: EffectsSource
}

/** Other correct answers of an input node and where they lead. `acceptSrc` (only when a grid was used) keeps the authored form so the review export can stay compact. Review-only: the runtime never reads it. */
export type CompiledInputBranch = { accept: CompiledAnswer[]; acceptSrc?: AcceptEntry[]; next: string }

export type CompiledOption = {
  text: RichText
  en?: string
  next: string
  effects?: EffectsSource
  etiquette?: { ja: RichText; en: string }
}

export type CompiledNode =
  | ({ type: 'line'; style: 'speech' | 'document'; backdrop?: string; text: RichText; next: string } & Spoken)
  | ({ type: 'input'; text: RichText; accept: CompiledAnswer[]; acceptSrc?: AcceptEntry[]; next: string; branches?: CompiledInputBranch[] } & Spoken)
  | ({ type: 'point'; map: 'body-front' | 'body-back'; text: RichText; /** body-region ids */ accept: string[]; next: string } & Spoken)
  | ({ type: 'choice'; text?: RichText; options: CompiledOption[] } & Spoken)
  | { type: 'branch'; if: ConditionSource; then: string; else: string }
  | { type: 'end' }

export type CompiledQuest = Pick<QuestSource, 'id' | 'title' | 'review' | 'presentation' | 'profiles' | 'readings' | 'start'> & {
  /** The profile this file was compiled for (variants resolved). */
  profile: Profile
  nodes: Record<string, CompiledNode>
  /** Word bases the vault marks as known (filled by the build when a vault is on). */
  vaultKnown: string[]
}

type QuestSlot = Extract<DaySource['slots'][number], { quest: string }>
type ReviewSlot = Extract<DaySource['slots'][number], { review: true }>
export type CompiledDay = Omit<DaySource, 'slots'> & { slots: ((QuestSlot & { profiles: Profile[] }) | ReviewSlot)[] }

export type CompiledNews = { id: string; day: number; headline: RichText; sentences: RichText[]; en: string; review: string }

export type CompiledGrammar = Record<string, GrammarSource & { exampleTexts: RichText[] }>

export type Issue = { level: 'error' | 'warning'; questId: string; nodeId?: string; message: string }
