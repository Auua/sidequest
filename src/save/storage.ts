import { get, set } from 'idb-keyval'
import { z } from 'zod'
import { ALL_PROFILES, type Profile } from '../content/schema'
import { newStory, type StoryState } from '../engine/story'
import type { SrsItem } from '../srs/srs'
import { NAME_RE } from './playerName'

export type Settings = { furigana: 'auto' | 'always' | 'never'; tts: boolean; profile: Profile | null; playerName: string }
export type PracticeEntry = { wrong: number; hints: number; last: string; questId: string; sentence: string; en: string }
export type SaveData = {
  version: 1
  story: StoryState
  srs: Record<string, SrsItem>
  settings: Settings
  /** Wrong answers and hints per teach id; `last` is an ISO date (YYYY-MM-DD). */
  practice?: Record<string, PracticeEntry>
  /** Snapshot at the last export: date, each card's lapses, each item's wrong + hints. */
  vaultExport?: { at: string; lapses: Record<string, number>; practice?: Record<string, number> }
  /** Per day: whether the news was read and the word bases picked into the notes. */
  news?: Record<string, { read: boolean; picks: string[] }>
}

export const SAVE_KEY = 'sidequest-save'

/** IndexedDB could not be read (private mode, blocked storage): the game runs in memory only. */
export class StorageUnavailableError extends Error {
  constructor(cause: unknown) {
    super('Save storage (IndexedDB) is unavailable', { cause })
    this.name = 'StorageUnavailableError'
  }
}

// ── Save shape (checked on load; a save that fails is backed up, not trusted) ──
const flagValue = z.union([z.boolean(), z.number(), z.string()])
const snapshot = z.object({ flags: z.record(z.string(), flagValue), relationships: z.record(z.string(), z.number()) })
const StorySchema = z.object({
  day: z.number().int().positive(),
  completedToday: z.array(z.string()),
  taughtToday: z.array(z.string()),
  flags: z.record(z.string(), flagValue),
  relationships: z.record(z.string(), z.number()),
  dayLog: z.array(z.object({ day: z.number().int(), quests: z.array(z.string()), startSnapshot: snapshot })),
  dayStart: snapshot,
})
const date = z.union([z.date(), z.string(), z.number()])
/** ts-fsrs card: the fields the scheduler reads; extra fields are kept. */
const CardSchema = z.looseObject({
  due: date,
  stability: z.number(),
  difficulty: z.number(),
  reps: z.number(),
  lapses: z.number(),
  state: z.number(),
  last_review: date.nullish(),
})
const RichTextSchema = z.object({ raw: z.string(), tokens: z.array(z.looseObject({ surface: z.string(), base: z.string() })) })
const SrsItemSchema = z.looseObject({
  id: z.string(),
  kind: z.enum(['word', 'grammar']),
  label: z.string(),
  reading: z.string().optional(),
  meaning: z.string(),
  example: z.object({ questId: z.string(), text: RichTextSchema, en: z.string() }),
  card: CardSchema,
})
const SaveSchema = z.object({
  version: z.literal(1),
  story: StorySchema,
  srs: z.record(z.string(), SrsItemSchema),
  settings: z.object({
    furigana: z.enum(['auto', 'always', 'never']),
    tts: z.boolean(),
    profile: z.enum(ALL_PROFILES).nullable(),
    playerName: z.string(),
  }),
  practice: z
    .record(z.string(), z.object({ wrong: z.number(), hints: z.number(), last: z.string(), questId: z.string(), sentence: z.string(), en: z.string() }))
    .optional(),
  news: z.record(z.string(), z.object({ read: z.boolean(), picks: z.array(z.string()) })).optional(),
  vaultExport: z.object({ at: z.string(), lapses: z.record(z.string(), z.number()), practice: z.record(z.string(), z.number()).optional() }).optional(),
})

export function defaultSave(): SaveData {
  return {
    version: 1,
    story: newStory(),
    srs: {},
    settings: { furigana: 'auto', tts: false, profile: null, playerName: '' },
  }
}

async function backUp(raw: unknown, why: string): Promise<SaveData> {
  const backup = `sidequest-save-backup-${Date.now()}`
  await set(backup, raw)
  console.warn(`${why}; backed up to ${backup}`)
  return defaultSave()
}

/**
 * Loads the save. An unknown version or a save that does not match the expected shape is backed up under
 * `sidequest-save-backup-<time>` and a fresh save is returned (the new-game screen). Throws
 * StorageUnavailableError when IndexedDB cannot be read at all.
 */
export async function loadSave(read: () => Promise<unknown> = () => get<unknown>(key), key: string = SAVE_KEY): Promise<SaveData> {
  let raw: unknown
  try {
    raw = await read()
  } catch (e) {
    throw new StorageUnavailableError(e)
  }
  if (raw === undefined) return defaultSave()
  if ((raw as { version?: unknown } | null)?.version !== 1) return backUp(raw, 'Unknown save version')
  const parsed = SaveSchema.safeParse(raw)
  if (!parsed.success) return backUp(raw, `Corrupt save (${parsed.error.issues[0]?.path.join('.') ?? '?'})`)
  // Keep the stored object itself (parsing would drop nothing we use, but cards keep their Date objects as stored).
  // A name that breaks the new-game rule is reset (progress kept) so the new-game screen asks again.
  const name = parsed.data.settings.playerName
  if (name !== '' && !NAME_RE.test(name)) {
    console.warn('Invalid saved player name; reset')
    ;(raw as SaveData).settings.playerName = ''
  }
  return raw as SaveData
}

export async function writeSave(d: SaveData, key: string = SAVE_KEY): Promise<void> {
  await set(key, d)
}
