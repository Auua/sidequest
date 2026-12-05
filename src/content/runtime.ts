// Browser-side loaders for the compiled content in public/content/ (written by `npm run content`).
import type { CompiledDay, CompiledGrammar, CompiledNews, CompiledQuest, QuestDict } from './compiled'
import type { CharactersSource, Profile } from './schema'

const base = (): string => import.meta.env?.BASE_URL ?? '/'

/** Fetches `content/<path>`; null when the file is missing (404, or the dev server's HTML fallback). */
async function getJson<T>(path: string): Promise<T | null> {
  const res = await fetch(`${base()}content/${path}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Failed to load content/${path}: ${res.status}`)
  if ((res.headers.get('content-type') ?? '').includes('text/html')) return null
  return (await res.json()) as T
}

async function need<T>(path: string): Promise<T> {
  const v = await getJson<T>(path)
  if (v === null) throw new Error(`Missing content/${path} (run npm run content)`)
  return v
}

export const loadDay = (n: number): Promise<CompiledDay | null> => getJson<CompiledDay>(`days/day${n}.json`)

/** The day's news item with its dictionary entries; null when the day has none. */
export const loadNews = (day: number): Promise<{ news: CompiledNews; dict: QuestDict } | null> =>
  getJson<{ news: CompiledNews; dict: QuestDict }>(`news/day${day}.json`)

export const loadCharacters = (): Promise<CharactersSource> => need<CharactersSource>('characters.json')

export const loadQuest = (id: string, profile: Profile): Promise<{ quest: CompiledQuest; dict: QuestDict }> =>
  need<{ quest: CompiledQuest; dict: QuestDict }>(`quests/${id}/${profile}.json`)

export const loadGrammar = async (): Promise<CompiledGrammar> => (await getJson<CompiledGrammar>('grammar.json')) ?? {}

/** Dictionary entries for the grammar notes' example words; merged into each quest's dict at play time. */
export const loadGrammarDict = async (): Promise<QuestDict> => (await getJson<QuestDict>('grammar-dict.json')) ?? {}

export const loadPlaces = async (): Promise<Record<string, { name: string }>> => (await getJson<Record<string, { name: string }>>('places.json')) ?? {}

/** Teach id → vault note id (`grammar:<gid>` / `word:<base>`); empty when the build had no vault. */
export const loadVaultLinks = async (): Promise<Record<string, string>> => (await getJson<Record<string, string>>('vault-links.json')) ?? {}
