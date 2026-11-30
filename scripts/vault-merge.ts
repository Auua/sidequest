// npm run vault-merge <export.json> [--apply]: merge a game export into the learning vault. Dry run unless --apply.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { parseEnv } from './lib/ai-review'
import { applyMerge, parseExport, planMerge, type Outcome } from './lib/merge'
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
const write = (p: string, content: string, flag?: 'wx'): void => {
  mkdirSync(dirname(join(dir, p)), { recursive: true })
  writeFileSync(join(dir, p), content, { encoding: 'utf8', ...(flag ? { flag } : {}) })
}

try {
  const exp = parseExport(readFileSync(file, 'utf8'))
  const actions = planMerge(exp, loadVault(dir), dir, read, list)
  const outcomes: Outcome[] = apply ? applyMerge(actions, dir, write, read) : actions.map((action) => ({ action, result: 'applied' as const }))
  let failed = 0
  for (const o of outcomes) {
    const a = o.action
    if (o.result === 'failed') {
      failed++
      console.log(`failed ${a.path}: ${o.reason}`)
    } else if (o.result === 'skipped') console.log(`skip ${a.path}: ${o.reason}`)
    else if (a.kind === 'mistake-note') console.log(`note ${a.path}${a.recurring ? ' (recurring)' : ''}`)
    else if (a.kind === 'status') console.log(`status ${a.path}: ${a.from} -> ${a.to}`)
    else if (a.kind === 'confidence') console.log(`confidence ${a.path}: ${a.from} -> ${a.to}`)
  }
  const n = (k: string) => outcomes.filter((o) => o.result === 'applied' && o.action.kind === k).length
  const skipped = outcomes.filter((o) => o.result === 'skipped').length
  console.log(`${n('mistake-note')} notes, ${n('status')} status, ${n('confidence')} confidence, ${skipped} skipped${failed ? `, ${failed} failed` : ''}${apply ? '' : ' (dry run)'}`)
  if (failed) process.exitCode = 1
} catch (e) {
  if (e instanceof VaultError || e instanceof Error) {
    console.error(`vault-merge: ${e.message}`)
    process.exit(1)
  }
  throw e
}
