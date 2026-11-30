import type { CompiledGrammar, QuestDict, RichText, Token } from '../content/compiled'
import type { SrsItem } from './srs'

export type ItemSource = { sentence: RichText; en: string; questId: string; dict: QuestDict; grammar: CompiledGrammar }

const own = <T>(rec: Record<string, T>, k: string): T | undefined => (Object.hasOwn(rec, k) ? rec[k] : undefined)

/**
 * Builds the SRS item for a teach id (`word:<base>` / `grammar:<id>`), using the teach sentence as the example.
 * `token` pins the word (a tapped token); otherwise it is looked up in the sentence by base, then surface.
 */
export function srsItemFor(id: string, src: ItemSource, token?: Token): Omit<SrsItem, 'card'> | null {
  const example = { questId: src.questId, text: src.sentence, en: src.en }
  if (id.startsWith('grammar:')) {
    const g = own(src.grammar, id.slice('grammar:'.length))
    return { id, kind: 'grammar', label: g?.title ?? id.slice('grammar:'.length), meaning: g?.en ?? '', example }
  }
  if (!id.startsWith('word:')) return null
  const base = id.slice('word:'.length)
  const t = token ?? src.sentence.tokens.find((x) => x.base === base) ?? src.sentence.tokens.find((x) => x.surface === base)
  const entry = t?.dictId !== undefined ? own(src.dict, t.dictId) : undefined
  const reading = t?.baseReading ?? entry?.kana[0] ?? t?.reading
  const sense = entry?.senses[t?.sense ?? 0] ?? entry?.senses[0]
  const meaning = t?.gloss ?? (sense?.gloss ?? []).slice(0, 3).join(', ')
  return { id, kind: 'word', label: base, ...(reading ? { reading } : {}), meaning, example }
}
