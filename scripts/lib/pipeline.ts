// Shared by build-content, validate and export-review: load content/, compile every quest per profile.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { compileDay, compileGrammar, compileNews, compileQuest, type CompileCtx, type CompileResult } from '../../src/content/compiler'
import { allTexts, checkBackdrops, checkDay, checkNewsDay, parseTatoebaTsv } from '../../src/content/issues'
import type { CompiledDay, CompiledGrammar, CompiledNews, Issue, QuestDict } from '../../src/content/compiled'
import {
  parseCharactersYaml,
  parseDayYaml,
  parseGrammarYaml,
  parseNewsYaml,
  parsePlacesYaml,
  parseQuestYaml,
  type CharactersSource,
  type GrammarSource,
  type NewsSource,
  type Profile,
  type QuestSource,
} from '../../src/content/schema'
import { parseEnv } from './ai-review'
import { VaultError, loadVault, matchWord, vaultDir, type VaultIndex } from './vault'
import { loadDictIndex } from '../../src/lang/dict'
import { getTokenizer } from '../../src/lang/tokenizer'

export const CONTENT = 'content'
const TATOEBA = 'data/raw/jpn_sentences.tsv'

export type CompiledQuestSet = { src: QuestSource; file: string; byProfile: Map<Profile, CompileResult> }
export type CompiledNewsItem = { src: NewsSource; file: string; result: { news: CompiledNews; dict: QuestDict } }
export type ContentBuild = {
  quests: CompiledQuestSet[]
  news: CompiledNewsItem[]
  days: CompiledDay[]
  grammar: CompiledGrammar
  /** Dictionary entries for the grammar notes' example sentences. */
  grammarDict: QuestDict
  characters: CharactersSource
  /** places.yaml: place id → name (empty when the file is missing). */
  places: Record<string, { name: string }>
  /** Teach id (`grammar:<id>` or `word:<base>`) to vault id; empty when the vault is off. */
  vaultLinks: Record<string, string>
  vaultOn: boolean
  issues: Issue[]
}

function yamlFiles(dir: string, recursive: boolean): string[] {
  if (!existsSync(dir)) return []
  return (readdirSync(dir, { recursive }) as string[])
    .filter((f) => f.endsWith('.yaml'))
    .sort()
    .map((f) => join(dir, f))
}

/** Parses each file, turning parse failures into error issues so one bad file doesn't hide the rest. */
function parseAll<T>(files: string[], parse: (text: string) => T, issues: Issue[]): { file: string; value: T }[] {
  return files.flatMap((file) => {
    try {
      return [{ file, value: parse(readFileSync(file, 'utf8')) }]
    } catch (e) {
      issues.push({ level: 'error', questId: file, message: (e as Error).message })
      return []
    }
  })
}

async function loadCtx(grammarIds: Set<string>, characters: CharactersSource): Promise<CompileCtx> {
  if (!existsSync(TATOEBA)) throw new Error('Run npm run fetch-data first')
  const [tokenizer, dict] = await Promise.all([getTokenizer(), loadDictIndex()])
  return { tokenizer, dict, tatoeba: parseTatoebaTsv(readFileSync(TATOEBA, 'utf8')), grammarIds, characters }
}

export type CtxLoader = (grammarIds: Set<string>, characters: CharactersSource) => Promise<CompileCtx>

/** Loads the vault index named by VAULT_DIR (.env.local or environment); null when unset. A broken vault exits 1. */
export function loadVaultForBuild(): VaultIndex | null {
  const envFile = existsSync('.env.local') ? parseEnv(readFileSync('.env.local', 'utf8')) : {}
  const dir = vaultDir(envFile, process.env)
  if (!dir) {
    console.log('vault: VAULT_DIR not set, vault checks skipped')
    return null
  }
  try {
    return loadVault(dir)
  } catch (e) {
    if (!(e instanceof VaultError)) throw e
    console.error(`vault: ${e.message}`)
    process.exit(1)
  }
}

/** Matches each content token of a compiled quest to a vault word: records `word:<base>` links, returns the bases marked known. */
function vaultWords(vault: VaultIndex, r: CompileResult, links: Record<string, string>): string[] {
  const known = new Set<string>()
  for (const t of Object.values(r.quest.nodes).flatMap((n) => allTexts(n).flatMap((x) => x.tokens))) {
    if (!t.content) continue
    const reading = t.baseReading ?? (t.dictId !== undefined ? r.dict[t.dictId]?.kana[0] : undefined) ?? t.reading
    const w = matchWord(vault, t.base, reading)
    if (!w) continue
    links[`word:${t.base}`] = w.id
    if (w.status === 'known') known.add(t.base)
  }
  return [...known].sort()
}

export async function buildContent(root = CONTENT, makeCtx: CtxLoader = loadCtx, vault: VaultIndex | null = null): Promise<ContentBuild> {
  const issues: Issue[] = []
  const characters = parseCharactersYaml(readFileSync(join(root, 'characters.yaml'), 'utf8'))
  const placesFile = join(root, 'places.yaml')
  const places = existsSync(placesFile) ? (parseAll([placesFile], parsePlacesYaml, issues)[0]?.value.places ?? {}) : {}
  const placeIds = new Set(Object.keys(places))
  const questSrcs = parseAll(yamlFiles(join(root, 'quests'), true), parseQuestYaml, issues)
  const daySrcs = parseAll(yamlFiles(join(root, 'days'), false), parseDayYaml, issues)
  const newsSrcs = parseAll(yamlFiles(join(root, 'news'), false), parseNewsYaml, issues)
  const grammarSrcs = parseAll(yamlFiles(join(root, 'grammar'), false), parseGrammarYaml, issues)

  const grammarIds = new Set<string>()
  const vaultLinks: Record<string, string> = {}
  const notes: GrammarSource[] = []
  for (const { file, value } of grammarSrcs) {
    if (grammarIds.has(value.id)) issues.push({ level: 'error', questId: file, message: `duplicate grammar id "${value.id}"` })
    grammarIds.add(value.id)
    notes.push(value)
    if (vault && value.vault) {
      if (vault.grammar.has(value.vault)) vaultLinks[`grammar:${value.id}`] = value.vault
      else issues.push({ level: 'error', questId: file, message: `vault id "${value.vault}" not found in the vault grammar notes` })
    }
  }

  const needsCtx = questSrcs.length > 0 || notes.length > 0 || newsSrcs.length > 0
  const ctx = needsCtx ? await makeCtx(grammarIds, characters) : undefined

  const quests: CompiledQuestSet[] = []
  const questProfiles = new Map<string, Profile[]>()
  for (const { file, value: src } of questSrcs) {
    if (questProfiles.has(src.id)) {
      issues.push({ level: 'error', questId: src.id, message: `duplicate quest id (${file})` })
      continue
    }
    questProfiles.set(src.id, src.profiles)
    issues.push(...checkBackdrops(src, placeIds))
    const byProfile = new Map<Profile, CompileResult>()
    for (const p of src.profiles) {
      const r = compileQuest(src, ctx!, p)
      if (vault) r.quest.vaultKnown = vaultWords(vault, r, vaultLinks)
      byProfile.set(p, r)
      issues.push(...r.issues)
    }
    quests.push({ src, file, byProfile })
  }

  const days: CompiledDay[] = []
  for (const { value: day } of daySrcs) {
    issues.push(...checkDay(day, new Set(questProfiles.keys()), placeIds))
    days.push(compileDay(day, questProfiles))
  }

  const dayNumbers = new Set(days.map((d) => d.day))
  const news: CompiledNewsItem[] = []
  const newsDays = new Set<number>()
  for (const { file, value: src } of newsSrcs) {
    if (newsDays.has(src.day)) {
      issues.push({ level: 'error', questId: `news-day${src.day}`, message: `duplicate news item for day ${src.day} (${file})` })
      continue
    }
    newsDays.add(src.day)
    issues.push(...checkNewsDay(src.day, dayNumbers, file))
    const { issues: newsIssues, ...result } = compileNews(src, ctx!)
    issues.push(...newsIssues)
    news.push({ src, file, result })
  }

  const { grammar, dict: grammarDict } = ctx ? compileGrammar(notes, ctx) : { grammar: {}, dict: {} }
  return { quests, news, days, grammar, grammarDict, characters, places, vaultLinks, vaultOn: vault !== null, issues }
}

/** One line per issue; an issue repeated for several profiles is printed once with all of them. */
export function formatIssues(issues: Issue[]): string[] {
  const groups = new Map<string, { i: Issue; profiles: string[] }>()
  for (const i of issues) {
    const m = /^\[([a-z-]+)\] (.*)$/s.exec(i.message)
    const msg = m?.[2] ?? i.message
    const key = JSON.stringify([i.level, i.questId, i.nodeId, msg])
    const g = groups.get(key)
    if (g) {
      if (m?.[1]) g.profiles.push(m[1])
    } else groups.set(key, { i: { ...i, message: msg }, profiles: m?.[1] ? [m[1]] : [] })
  }
  return [...groups.values()].map(({ i, profiles }) => {
    const where = i.nodeId ? `${i.questId}/${i.nodeId}` : i.questId
    const tag = profiles.length > 0 ? ` [${profiles.join(',')}]` : ''
    return `${i.level === 'error' ? 'ERROR  ' : 'warning'} ${where}${tag}: ${i.message}`
  })
}

/** Prints issues and a count line; returns true when there are errors. */
export function report(issues: Issue[]): boolean {
  for (const line of formatIssues(issues)) console.log(line)
  const errors = issues.filter((i) => i.level === 'error').length
  console.log(`${errors} error(s), ${issues.length - errors} warning(s)`)
  return errors > 0
}
