import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { hira } from '../../src/lang/dict'

export type VaultStatus = 'new' | 'learning' | 'shaky' | 'known'
export type VaultGrammar = { id: string; path: string; ja: string; jlpt?: string; status: VaultStatus; confidence?: number; en?: string }
export type VaultWord = { id: string; path: string; head: string; reading?: string; jlpt?: string; status: VaultStatus; en?: string }
export type VaultAlias = { id: string; kept: string; dropped: string }
export type VaultIndex = { grammar: Map<string, VaultGrammar>; words: Map<string, VaultWord>; aliases: VaultAlias[] }

export class VaultError extends Error {}

const STATUSES: readonly string[] = ['new', 'learning', 'shaky', 'known']

const Manifest = z.object({
  schemaVersion: z.number(),
  shards: z.object({
    grammar: z.array(z.string()),
    vocab: z.array(z.string()),
    verb: z.array(z.string()),
  }),
})

const Meaning = z.object({ en: z.string().nullish() }).nullish()
const Rec = z.object({
  path: z.string(),
  ja: z.string().optional(),
  jlpt: z.string().nullish(),
  status: z.unknown().optional(),
  confidence: z.number().nullish(),
  reading: z.string().nullish(),
  meaning: Meaning,
})
type Rec = z.infer<typeof Rec>

export function vaultDir(envFile: Record<string, string>, env: NodeJS.ProcessEnv): string | null {
  // An explicitly empty environment value switches the vault off even when .env.local sets it.
  return (env.VAULT_DIR ?? envFile.VAULT_DIR) || null
}

export function vaultIdOf(path: string): string {
  const base = path.slice(path.lastIndexOf('/') + 1)
  return base.replace(/\.md$/, '')
}

export function headOf(id: string): string {
  return id.replace(/\s*[(（].*$/, '')
}

const statusOf = (s: unknown): VaultStatus => (typeof s === 'string' && STATUSES.includes(s) ? (s as VaultStatus) : 'new')

function readLines(file: string, shard: string): Rec[] {
  const out: Rec[] = []
  if (!existsSync(file)) throw new VaultError(`${shard} listed in manifest but missing: ${file}`)
  readFileSync(file, 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return
    const where = `${shard}:${i + 1}`
    let raw: unknown
    try {
      raw = JSON.parse(line)
    } catch {
      throw new VaultError(`${where}: invalid JSON`)
    }
    const r = Rec.safeParse(raw)
    if (!r.success) throw new VaultError(`${where}: ${r.error.issues[0]?.message ?? 'bad record'}`)
    out.push(r.data)
  })
  return out
}

function add<T extends { path: string }>(map: Map<string, T>, id: string, rec: T, kind: string): void {
  const prev = map.get(id)
  if (prev) throw new VaultError(`duplicate ${kind} id "${id}": ${prev.path} and ${rec.path}`)
  map.set(id, rec)
}

export function loadVault(dir: string): VaultIndex {
  const base = join(dir, '.cc', 'index')
  const manifestPath = join(base, 'manifest.json')
  if (!existsSync(manifestPath)) throw new VaultError(`vault index not found: ${manifestPath}`)
  let rawManifest: unknown
  try {
    rawManifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  } catch {
    throw new VaultError(`${manifestPath}: invalid JSON`)
  }
  const version = (rawManifest as { schemaVersion?: unknown } | null)?.schemaVersion
  if (version !== 1) throw new VaultError(`${manifestPath}: unsupported schemaVersion ${String(version)} (expected 1)`)
  const m = Manifest.safeParse(rawManifest)
  if (!m.success) throw new VaultError(`${manifestPath}: ${m.error.issues[0]?.message ?? 'bad manifest'}`)

  const grammar = new Map<string, VaultGrammar>()
  const words = new Map<string, VaultWord>()
  for (const shard of m.data.shards.grammar) {
    for (const r of readLines(join(base, shard), shard)) {
      const id = vaultIdOf(r.path)
      add(grammar, id, {
        id, path: r.path, ja: r.ja ?? id, status: statusOf(r.status),
        ...(r.jlpt ? { jlpt: r.jlpt } : {}),
        ...(r.confidence != null ? { confidence: r.confidence } : {}),
        ...(r.meaning?.en ? { en: r.meaning.en } : {}),
      }, 'grammar')
    }
  }
  const aliases: VaultAlias[] = []
  const vocabIds = new Set<string>()
  const toWord = (r: Rec, id: string): VaultWord => ({
    id, path: r.path, head: headOf(id), status: statusOf(r.status),
    ...(r.reading ? { reading: r.reading } : {}),
    ...(r.jlpt ? { jlpt: r.jlpt } : {}),
    ...(r.meaning?.en ? { en: r.meaning.en } : {}),
  })
  for (const shard of m.data.shards.vocab) {
    for (const r of readLines(join(base, shard), shard)) {
      const id = vaultIdOf(r.path)
      add(words, id, toWord(r, id), 'word')
      vocabIds.add(id)
    }
  }
  const verbIds = new Set<string>()
  for (const shard of m.data.shards.verb) {
    for (const r of readLines(join(base, shard), shard)) {
      const id = vaultIdOf(r.path)
      if (verbIds.has(id)) add(words, id, toWord(r, id), 'word')
      verbIds.add(id)
      const prev = words.get(id)
      if (prev && vocabIds.has(id)) {
        aliases.push({ id, kept: r.path, dropped: prev.path })
        vocabIds.delete(id)
      }
      words.set(id, toWord(r, id))
    }
  }
  return { grammar, words, aliases }
}

const byHead = new WeakMap<VaultIndex, Map<string, VaultWord[]>>()

function headIndex(vault: VaultIndex): Map<string, VaultWord[]> {
  let m = byHead.get(vault)
  if (!m) {
    m = new Map()
    for (const w of vault.words.values()) {
      const list = m.get(w.head)
      if (list) list.push(w)
      else m.set(w.head, [w])
    }
    byHead.set(vault, m)
  }
  return m
}

/** The vault word for a dictionary-form token: same head, and the same reading when the note gives one. First match wins. */
export function matchWord(vault: VaultIndex, base: string, baseReading: string | undefined): VaultWord | undefined {
  return headIndex(vault).get(base)?.find((w) => w.reading === undefined || (baseReading !== undefined && hira(w.reading) === hira(baseReading)))
}
