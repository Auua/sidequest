import { parse as parseYaml } from 'yaml'
import { z } from 'zod'

const nodeId = z.string().min(1)

// ── Player profile: player gender × partner gender ─────────────────────────
export const GENDERS = ['female', 'male'] as const
export type Gender = (typeof GENDERS)[number]
/** `<player>-<partner>`, e.g. 'f-m' = female player dating a man. */
export const ALL_PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
export type Profile = (typeof ALL_PROFILES)[number]
const letter = (g: 'f' | 'm'): Gender => (g === 'f' ? 'female' : 'male')
export function profileParts(p: Profile): { player: Gender; partner: Gender } {
  const [a, b] = p.split('-') as ['f' | 'm', 'f' | 'm']
  return { player: letter(a), partner: letter(b) }
}

export const WhenSchema = z
  .object({ player: z.enum(GENDERS).optional(), partner: z.enum(GENDERS).optional() })
  .strict()
  .refine((w) => w.player !== undefined || w.partner !== undefined, 'when needs player and/or partner')
export type When = z.infer<typeof WhenSchema>
export function matchesWhen(w: When, p: Profile): boolean {
  const parts = profileParts(p)
  return (w.player === undefined || w.player === parts.player) && (w.partner === undefined || w.partner === parts.partner)
}

// ── Body map regions for `point` nodes. Sided regions are the *character's* own right/left. ──
const SIDED = ['eye', 'ear', 'shoulder', 'arm', 'elbow', 'wrist', 'hand', 'thigh', 'knee', 'shin', 'calf', 'ankle', 'heel', 'foot'] as const
const SINGLE = ['head', 'face', 'nose', 'mouth', 'neck', 'throat', 'chest', 'stomach', 'back', 'lower-back', 'buttocks'] as const
export const BODY_REGIONS = [...SINGLE, ...SIDED.flatMap((r) => [`${r}-r`, `${r}-l`] as const)] as [string, ...string[]]
export const BODY_MAPS = ['body-front', 'body-back'] as const

/** `{player}` is replaced by the player's chosen kana name at runtime; not allowed where answers are matched. */
const noPlayerName = (s: string) => !s.includes('{player}')
const flagValue = z.union([z.boolean(), z.number(), z.string()])

export const HintsSchema = z.object({
  /** Step 1: the same idea in simpler Japanese. */
  ja: z.string().min(1),
  /** Step 2: a reading or grammar note (Japanese). */
  note: z.string().min(1),
  /** Step 3: English. */
  en: z.string().min(1),
})

export const TeachSchema = z.object({
  words: z.array(z.string().min(1)).default([]),
  grammar: z.array(z.string().min(1)).default([]),
})

export const EffectsSchema = z.object({
  flags: z.record(z.string(), flagValue).optional(),
  /** Deltas added to the named relationship score. */
  relationships: z.record(z.string(), z.number()).optional(),
})

export const SourceSchema = z.union([z.literal('authored'), z.string().regex(/^tatoeba:\d+$/)])

export const ConditionSchema = z.union([
  z.object({ flag: z.string().min(1), equals: flagValue.default(true) }).strict(),
  z.object({ relationship: z.string().min(1), gte: z.number() }).strict(),
])

const ChoiceOptionRef = () => ChoiceOption

const answerText = z.string().min(1).refine(noPlayerName, 'accept answers cannot contain {player}')
/** Compact accept entry: every `prefix[i] + core[j]` is accepted. `''` in `prefix` means "no prefix". */
const AcceptGridSchema = z
  .object({
    prefix: z.array(z.string().refine(noPlayerName, 'accept answers cannot contain {player}')).min(1),
    core: z.array(answerText).min(1),
  })
  .strict()
export type AcceptGrid = z.infer<typeof AcceptGridSchema>
/** A plain accepted answer or a prefix × core grid. */
export type AcceptEntry = string | AcceptGrid
const acceptEntry = z.union([answerText, AcceptGridSchema])

export const isAcceptGrid = (e: AcceptEntry): e is AcceptGrid => typeof e !== 'string'
export const gridSize = (g: AcceptGrid): number => g.prefix.length * g.core.length

/** Expands grids to every prefix + core pair; plain strings stay as they are. Order kept, duplicates dropped. */
export function expandAccept(entries: readonly AcceptEntry[]): string[] {
  const out = new Set<string>()
  for (const e of entries) {
    if (typeof e === 'string') out.add(e)
    else for (const p of e.prefix) for (const c of e.core) out.add(p + c)
  }
  return [...out]
}
/** Another set of correct answers for an input node, leading somewhere else (e.g. "yes, please" vs "no, thanks"). */
export const InputBranchSchema = z.object({ accept: z.array(acceptEntry).min(1), next: nodeId }).strict()

/** Per-profile override of a node's wording; first matching variant wins, fields replace the base. */
const VariantSchema = z
  .object({
    when: WhenSchema,
    speaker: z.string().optional(),
    text: z.string().optional(),
    source: z.lazy(() => SourceSchema).optional(),
    hints: z.lazy(() => HintsSchema).optional(),
    teach: z.lazy(() => TeachSchema).optional(),
    accept: z.array(acceptEntry).optional(),
    branches: z.array(InputBranchSchema).optional(),
    options: z.array(z.lazy(ChoiceOptionRef)).optional(),
  })
  .strict()

const spoken = {
  /** A character id from content/characters.yaml (or `partner`), or a literal label like 店員. */
  speaker: z.string().optional(),
  source: SourceSchema,
  hints: HintsSchema,
  teach: TeachSchema.optional(),
  effects: EffectsSchema.optional(),
  variants: z.array(VariantSchema).optional(),
}

/** Id of a place in content/places.yaml. */
const placeId = z.string().regex(/^[a-z0-9-]+$/)

const LineNode = z.object({
  type: z.literal('line'),
  ...spoken,
  style: z.enum(['speech', 'document']).default('speech'),
  /** A place id from content/places.yaml: from this node on, the scene's backdrop switches to it. */
  backdrop: placeId.optional(),
  text: z.string().min(1),
  next: nodeId,
})

const InputNode = z.object({
  type: z.literal('input'),
  ...spoken,
  text: z.string().min(1),
  accept: z.array(acceptEntry).min(1),
  next: nodeId,
  /** Other correct answers, checked in order after `accept`; the first match goes to that branch's `next`. */
  branches: z.array(InputBranchSchema).optional(),
})

const PointNode = z.object({
  type: z.literal('point'),
  ...spoken,
  map: z.enum(BODY_MAPS),
  text: z.string().min(1),
  /** Accepted body-region ids, e.g. [knee-r]. */
  accept: z.array(z.enum(BODY_REGIONS)).min(1),
  next: nodeId,
})

const ChoiceOption = z.object({
  text: z.string().min(1),
  en: z.string().optional(),
  next: nodeId,
  effects: EffectsSchema.optional(),
  etiquette: z.object({ ja: z.string().min(1), en: z.string().min(1) }).optional(),
})

const ChoiceNode = z.object({
  type: z.literal('choice'),
  ...spoken,
  text: z.string().optional(),
  options: z.array(ChoiceOption).min(2).max(9),
})

const BranchNode = z.object({
  type: z.literal('branch'),
  if: ConditionSchema,
  then: nodeId,
  else: nodeId,
})

const EndNode = z.object({ type: z.literal('end') })

export const NodeSchema = z.discriminatedUnion('type', [LineNode, InputNode, PointNode, ChoiceNode, BranchNode, EndNode])

const jmdictId = z.union([z.number().int().positive().transform(String), z.string().regex(/^\d+$/)])
/** Limits an override or pin to tokens of one part of speech (kuromoji 名詞 / 動詞 / 形容詞). */
export const PosGuardSchema = z.enum(['noun', 'verb', 'adjective'])
export type PosGuard = z.infer<typeof PosGuardSchema>
export const KUROMOJI_POS: Record<PosGuard, string> = { noun: '名詞', verb: '動詞', adjective: '形容詞' }
/** True when the token's kuromoji part of speech passes the guard (no guard: always). */
export const posMatches = (guard: PosGuard | undefined, pos: string): boolean => guard === undefined || KUROMOJI_POS[guard] === pos

/**
 * A `senses:` pin. `1586265` (or `{ id: 1586265 }`) picks that JMdict entry; `sense: 2` its second sense (counted
 * from 1); `{ gloss: "…" }` is an authored meaning for a word JMdict lacks. Normalized to `{ id, sense? } | { gloss }`.
 */
export const SensePinSchema = z.union([
  jmdictId.transform((id): { id: string; sense?: number; pos?: PosGuard } => ({ id })),
  z.object({ id: jmdictId, sense: z.number().int().min(1).optional(), pos: PosGuardSchema.optional() }).strict(),
  z.object({ gloss: z.string().min(1), pos: PosGuardSchema.optional() }).strict(),
])
export type SensePin = z.infer<typeof SensePinSchema>

const kanaReading = z.string().regex(/^[ぁ-ゟー]+$/)
/** A reading override: the kana, or the kana plus the dictionary base word the token means (and its reading). */
export const ReadingSpecSchema = z.union([
  kanaReading,
  z.object({ reading: kanaReading, pos: PosGuardSchema.optional(), base: z.string().min(1).optional(), baseReading: z.string().regex(/^[ぁ-ゟァ-ヺー]+$/).optional() }).strict(),
])
export const ReadingsSchema = z.record(z.string(), ReadingSpecSchema).default({})
export type ReadingSpec = z.infer<typeof ReadingSpecSchema>
/** The kana of a reading override. */
export const readingOf = (r: ReadingSpec): string => (typeof r === 'string' ? r : r.reading)

export const QuestSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  review: z.enum(['unreviewed', 'ai-checked', 'human-reviewed']),
  presentation: z.enum(['dialogue', 'phone']).default('dialogue'),
  /** Which player/partner profiles this quest is written for. Default: all (gender-neutral quest). */
  profiles: z.array(z.enum(ALL_PROFILES)).min(1).default([...ALL_PROFILES]),
  /** Surface → hiragana reading overrides for words kuromoji misreads. */
  readings: ReadingsSchema,
  /** Surface or base → the JMdict entry (and sense) the card and popup show, or an authored gloss. */
  senses: z.record(z.string(), SensePinSchema).default({}),
  start: nodeId,
  nodes: z.record(nodeId, NodeSchema),
})

export const TimeOfDay = z.enum(['朝', '昼', '夕方', '夜'])

/** A slot runs only when this holds: the flag equals `equals`, or differs from `notEquals` (an unset flag passes `notEquals` only). */
export const SlotCondition = z
  .object({ flag: z.string().min(1), equals: flagValue.optional(), notEquals: flagValue.optional() })
  .strict()
  .refine((c) => (c.equals === undefined) !== (c.notEquals === undefined), 'give exactly one of equals, notEquals')
export type SlotConditionSource = z.infer<typeof SlotCondition>

/**
 * `away`: the quest happens at this place (a places.yaml id). `location: station` starts it from the station door;
 * `location: away` is a no-walk slot, started from the HUD's 続ける button (a review slot may omit `away`: it shows
 * the previous away slot's backdrop). `if`: skip the slot unless the story flag condition holds.
 * `spawn: station`: when this town slot becomes next, the player is placed at the station's door.
 */
const QuestSlot = z
  .object({ quest: z.string().min(1), location: z.string().min(1), time: TimeOfDay, away: placeId.optional(), if: SlotCondition.optional(), spawn: z.literal('station').optional() })
  .strict()
const ReviewSlot = z.object({ review: z.literal(true), location: z.string().min(1), time: TimeOfDay, away: placeId.optional() }).strict()

const isRealDate = (s: string): boolean => {
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s)
}

export const DaySchema = z.object({
  day: z.number().int().positive(),
  title: z.string().min(1),
  /** In-game calendar date, `YYYY-MM-DD` (day 1 = 2026-11-30). */
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(isRealDate, 'not a real calendar date')
    .optional(),
  weekday: z.enum(['月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日', '日曜日']).optional(),
  slots: z
    .array(z.union([QuestSlot, ReviewSlot]))
    .min(1)
    .superRefine((slots, ctx) => {
      slots.forEach((s, i) => {
        if ('away' in s && s.away !== undefined && s.location !== 'station' && s.location !== 'away') {
          ctx.addIssue({ code: 'custom', path: [i, 'location'], message: `an away slot must have location: station or away (got "${s.location}")` })
        }
        if ('quest' in s && s.location === 'away' && s.away === undefined) {
          ctx.addIssue({ code: 'custom', path: [i, 'away'], message: 'a quest slot with location: away needs an away place' })
        }
        if ('review' in s && s.away !== undefined && s.location !== 'away') {
          ctx.addIssue({ code: 'custom', path: [i, 'location'], message: `a review slot with an away place must have location: away (got "${s.location}")` })
        }
      })
    }),
})

/** A short news item shown on a day (content/news/dayN.yaml). It teaches nothing by itself, so there is no `teach`. */
export const NewsSchema = z
  .object({
    day: z.number().int().positive(),
    headline: z.string().min(1).refine(noPlayerName, 'news text cannot contain {player}'),
    text: z.string().min(1).refine(noPlayerName, 'news text cannot contain {player}'),
    en: z.string().min(1),
    source: z.literal('authored'),
    review: z.enum(['unreviewed', 'ai-checked', 'human-reviewed']),
    readings: ReadingsSchema,
    senses: z.record(z.string(), SensePinSchema).default({}),
  })
  .strict()

export const newsId = (day: number): string => `news-day${day}`

export const PlacesSchema = z.object({ places: z.record(placeId, z.object({ name: z.string().min(1) }).strict()) }).strict()
export type PlacesSource = z.infer<typeof PlacesSchema>

export const GrammarSchema = z.object({
  id: z.string().regex(/^g-[a-z0-9-]+$/),
  title: z.string().min(1),
  pattern: z.string().min(1),
  ja: z.string().min(1),
  en: z.string().min(1),
  /** Id of the matching note in the learning vault (internal, never shown). */
  vault: z.string().min(1).optional(),
  examples: z.array(z.object({ ja: z.string().min(1), en: z.string().min(1) })).default([]),
})

const CharacterSchema = z.object({ name: z.string().min(1), reading: z.string().optional() }).strict()
export const CharactersSchema = z.object({
  characters: z
    .record(z.string().regex(/^[a-z0-9-]+$/), CharacterSchema)
    .refine((c) => !('partner' in c), 'the id "partner" is reserved; define it under partner:'),
  partner: z.object({ male: CharacterSchema, female: CharacterSchema }),
})

export type HintsSource = z.infer<typeof HintsSchema>
export type EffectsSource = z.infer<typeof EffectsSchema>
export type ConditionSource = z.infer<typeof ConditionSchema>
export type NodeSource = z.infer<typeof NodeSchema>
export type QuestSource = z.infer<typeof QuestSchema>
export type DaySource = z.infer<typeof DaySchema>
export type NewsSource = z.infer<typeof NewsSchema>
export type GrammarSource = z.infer<typeof GrammarSchema>
export type CharactersSource = z.infer<typeof CharactersSchema>
export type Character = z.infer<typeof CharacterSchema>

function parseWith<T>(schema: z.ZodType<T>, text: string, what: string): T {
  const result = schema.safeParse(parseYaml(text))
  if (result.success) return result.data
  const details = result.error.issues.map((i) => `  ${i.path.join('.') || '(root)'}: ${i.message}`).join('\n')
  throw new Error(`Invalid ${what}:\n${details}`)
}

export const parseQuestYaml = (text: string): QuestSource => parseWith(QuestSchema, text, 'quest')
export const parseDayYaml = (text: string): DaySource => parseWith(DaySchema, text, 'day')
export const parsePlacesYaml = (text: string): PlacesSource => parseWith(PlacesSchema, text, 'places')
export const parseGrammarYaml = (text: string): GrammarSource => parseWith(GrammarSchema, text, 'grammar note')
export const parseNewsYaml = (text: string): NewsSource => parseWith(NewsSchema, text, 'news item')
export const parseCharactersYaml = (text: string): CharactersSource => parseWith(CharactersSchema, text, 'characters')
