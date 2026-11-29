import { parse as parseYaml } from 'yaml'
import { z } from 'zod'

const nodeId = z.string().min(1)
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

const spoken = {
  speaker: z.string().optional(),
  source: SourceSchema,
  hints: HintsSchema,
  teach: TeachSchema.optional(),
  effects: EffectsSchema.optional(),
}

const LineNode = z.object({
  type: z.literal('line'),
  ...spoken,
  style: z.enum(['speech', 'document']).default('speech'),
  text: z.string().min(1),
  next: nodeId,
})

const InputNode = z.object({
  type: z.literal('input'),
  ...spoken,
  text: z.string().min(1),
  accept: z.array(z.string().min(1)).min(1),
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

export const NodeSchema = z.discriminatedUnion('type', [LineNode, InputNode, ChoiceNode, BranchNode, EndNode])

export const QuestSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  review: z.enum(['unreviewed', 'ai-checked', 'human-reviewed']),
  presentation: z.enum(['dialogue', 'phone']).default('dialogue'),
  /** Surface → hiragana reading overrides for words kuromoji misreads. */
  readings: z.record(z.string(), z.string().regex(/^[ぁ-ゟー]+$/)).default({}),
  start: nodeId,
  nodes: z.record(nodeId, NodeSchema),
})

export const TimeOfDay = z.enum(['朝', '昼', '夕方', '夜'])

const QuestSlot = z.object({ quest: z.string().min(1), location: z.string().min(1), time: TimeOfDay }).strict()
const ReviewSlot = z.object({ review: z.literal(true), location: z.string().min(1), time: TimeOfDay }).strict()

export const DaySchema = z.object({
  day: z.number().int().positive(),
  title: z.string().min(1),
  slots: z.array(z.union([QuestSlot, ReviewSlot])).min(1),
})

export const GrammarSchema = z.object({
  id: z.string().regex(/^g-[a-z0-9-]+$/),
  title: z.string().min(1),
  pattern: z.string().min(1),
  ja: z.string().min(1),
  en: z.string().min(1),
  examples: z.array(z.object({ ja: z.string().min(1), en: z.string().min(1) })).default([]),
})

export type HintsSource = z.infer<typeof HintsSchema>
export type EffectsSource = z.infer<typeof EffectsSchema>
export type ConditionSource = z.infer<typeof ConditionSchema>
export type NodeSource = z.infer<typeof NodeSchema>
export type QuestSource = z.infer<typeof QuestSchema>
export type DaySource = z.infer<typeof DaySchema>
export type GrammarSource = z.infer<typeof GrammarSchema>

function parseWith<T>(schema: z.ZodType<T>, text: string, what: string): T {
  const result = schema.safeParse(parseYaml(text))
  if (result.success) return result.data
  const details = result.error.issues.map((i) => `  ${i.path.join('.') || '(root)'}: ${i.message}`).join('\n')
  throw new Error(`Invalid ${what}:\n${details}`)
}

export const parseQuestYaml = (text: string): QuestSource => parseWith(QuestSchema, text, 'quest')
export const parseDayYaml = (text: string): DaySource => parseWith(DaySchema, text, 'day')
export const parseGrammarYaml = (text: string): GrammarSource => parseWith(GrammarSchema, text, 'grammar note')
