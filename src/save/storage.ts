import { get, set } from 'idb-keyval'
import type { Profile } from '../content/schema'
import { newStory, type StoryState } from '../engine/story'
import type { SrsItem } from '../srs/srs'

export type Settings = { furigana: 'auto' | 'always' | 'never'; tts: boolean; profile: Profile | null; playerName: string }
export type SaveData = { version: 1; story: StoryState; srs: Record<string, SrsItem>; settings: Settings }

const KEY = 'sidequest-save'

export function defaultSave(): SaveData {
  return {
    version: 1,
    story: newStory(),
    srs: {},
    settings: { furigana: 'auto', tts: false, profile: null, playerName: '' },
  }
}

export async function loadSave(): Promise<SaveData> {
  const raw = await get<unknown>(KEY)
  if (raw === undefined) return defaultSave()
  if ((raw as { version?: unknown } | null)?.version === 1) return raw as SaveData
  const backup = `sidequest-save-backup-${Date.now()}`
  await set(backup, raw)
  console.warn(`Unknown save version; backed up to ${backup}`)
  return defaultSave()
}

export async function writeSave(d: SaveData): Promise<void> {
  await set(KEY, d)
}
