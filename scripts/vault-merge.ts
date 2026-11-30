// npm run vault-merge <export.json> [--apply]: merge a game export into the learning vault. Dry run unless --apply.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { parseEnv } from './lib/ai-review'
import { applyMerge, parseExport, planMerge, type MergeAction } from './lib/merge'
import { loadVault, VaultError, vaultDir } from './lib/vault'

const file = process.argv.slice(2).find((a) => !a.startsWith('--'))
const apply = process.argv.includes('--apply')
if (!file) {
  console.error('usage: npm run vault-merge <export.json> [--apply]')
  process.exit(1)
}
const envFile = existsSync('.env.local') ? parseEnv(readFileSync('.env.local', 'utf8')) : {}
const dir = vaultDir(envFile, process.env)
if (!dir) {
  console.error('vault: VAULT_DIR not set')
  process.exit(1)
}

const read = (p: string): string | null => {
  try {
    return readFileSync(join(dir, p), 'utf8')
  } catch {
    return null
  }
}
const list = (p: string): string[] => {
  try {
    return readdirSync(join(dir, p))
  } catch {
    return []
  }
}
const write = (p: string, content: string): void => {
  mkdirSync(dirname(join(dir, p)), { recursive: true })
  writeFileSync(join(dir, p), content, 'utf8')
}

try {
  const exp = parseExport(readFileSync(file, 'utf8'))
  const actions = planMerge(exp, loadVault(dir), dir, read, list)
  const lateSkips = apply ? applyMerge(actions, dir, write, read) : []
  const all: MergeAction[] = [...actions, ...lateSkips]
  for (const a of all) {
    if (a.kind === 'mistake-note') console.log(`note ${a.path}${a.recurring ? ' (recurring)' : ''}`)
    else if (a.kind === 'status') console.log(`status ${a.path}: ${a.from} -> ${a.to}`)
    else if (a.kind === 'confidence') console.log(`confidence ${a.path}: ${a.from} -> ${a.to}`)
    else console.log(`skip ${a.path}: ${a.reason}`)
  }
  const n = (k: MergeAction['kind']) => all.filter((a) => a.kind === k).length
  console.log(`${n('mistake-note')} notes, ${n('status')} status, ${n('confidence')} confidence, ${n('skip')} skipped${apply ? '' : ' (dry run)'}`)
} catch (e) {
  if (e instanceof VaultError || e instanceof Error) {
    console.error(`vault-merge: ${e.message}`)
    process.exit(1)
  }
  throw e
}
