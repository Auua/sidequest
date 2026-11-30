import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { VaultExport, VaultExportItem } from '../../src/save/vaultExport'
import { applyMerge, parseExport, planMerge, type MergeAction } from '../../scripts/lib/merge'
import { loadVault } from '../../scripts/lib/vault'

const FIXTURE = join(__dirname, '..', 'fixtures', 'vault-merge')
let dir = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'merge-'))
  cpSync(FIXTURE, dir, { recursive: true })
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

const item = (vaultId: string, extra: Partial<VaultExportItem> = {}): VaultExportItem => ({
  teachId: `grammar:${vaultId}`, vaultId, kind: 'grammar', label: vaultId, sentence: '食べてもいいです。', en: 'You may eat.', wrong: 2, hints: 1, lapses: 0, ...extra,
})
const exp = (...items: VaultExportItem[]): VaultExport => ({ format: 'sidequest-vault-export', version: 1, exportedAt: '2026-11-30', since: null, items })
const read = (p: string) => {
  try { return readFileSync(join(dir, p), 'utf8') } catch { return null }
}
const list = (p: string) => (existsSync(join(dir, p)) ? readdirSync(join(dir, p)) : [])
const plan = (e: VaultExport) => planMerge(e, loadVault(dir), dir, read, list)
const kinds = (a: MergeAction[]) => a.map((x) => x.kind)
const NOTE = 'Japanese/90 Paivakirja/Virheet/2026-11-30 '

describe('vault-merge', () => {
  it('plans a mistake note and new→shaky for a new note', () => {
    const a = plan(exp(item('Uusi')))
    expect(kinds(a)).toEqual(['mistake-note', 'status'])
    expect(a[0]).toMatchObject({ path: `${NOTE}Uusi.md`, recurring: false })
    expect(a[1]).toMatchObject({ path: 'Japanese/Kielioppi/Uusi.md', from: 'new', to: 'shaky' })
    const c = (a[0] as { content: string }).content
    expect(c).toContain('topic: "[[Uusi]]"')
    expect(c).toContain('tags: [mistake, sidequest]')
    expect(c).toContain('> ❌ (sidequest: 2 wrong, 1 hints, 0 lapses — Uusi)')
    expect(c).toContain('> ⭕ 食べてもいいです。\n> You may eat.')
    expect(c.indexOf('## Mitä kirjoitin/sanoin')).toBeLessThan(c.indexOf('## Kortit'))
  })

  it('treats a quoted learning status as learning→shaky', () => {
    const a = plan(exp(item('Toistuva')))
    expect(a.find((x) => x.kind === 'status')).toMatchObject({ from: 'learning' })
  })

  it('known keeps status and lowers confidence 3→2', () => {
    const a = plan(exp(item('Tuttu')))
    expect(kinds(a)).toEqual(['mistake-note', 'confidence'])
    expect(a[1]).toMatchObject({ from: 3, to: 2 })
  })

  it('confidence 1 stays 1', () => {
    expect(kinds(plan(exp(item('Yksi'))))).toEqual(['mistake-note'])
  })

  it('a second merge of the same export plans only skips', () => {
    const e = exp(item('Uusi'), item('Tuttu'))
    for (const a of plan(e)) if (a.kind === 'mistake-note') writeFileSync(join(dir, a.path), a.content)
    const again = plan(e)
    expect(kinds(again)).toEqual(['skip', 'skip'])
    expect(again[0]).toMatchObject({ reason: 'already merged' })
  })

  it('an earlier note for the same id sets recurring: true', () => {
    const a = plan(exp(item('Toistuva')))
    expect(a[0]).toMatchObject({ kind: 'mistake-note', recurring: true })
    expect((a[0] as { content: string }).content).toContain('recurring: true')
  })

  it('skips items without a vault id or missing from the index', () => {
    const a = plan(exp(item('x', { vaultId: undefined }), item('Olematon')))
    expect(a.map((x) => x.kind)).toEqual(['skip', 'skip'])
  })

  it('a note without a status line or with CRLF is skipped and left byte-identical after apply', () => {
    const files = ['Japanese/Kielioppi/Ilman.md', 'Japanese/Kielioppi/Crlf.md']
    const before = files.map((f) => readFileSync(join(dir, f)))
    const a = plan(exp(item('Ilman'), item('Crlf')))
    expect(a.filter((x) => x.kind === 'skip').map((x) => (x as { reason: string }).reason)).toEqual(['no status line', 'CRLF line endings'])
    applyMerge(a, dir, (p, c) => writeFileSync(join(dir, p), c), read)
    expect(files.map((f) => readFileSync(join(dir, f)))).toEqual(before)
  })

  it('a known note without a confidence line is skipped', () => {
    writeFileSync(join(dir, 'Japanese/Kielioppi/Tuttu.md'), '---\nstatus: known\n---\n')
    expect(plan(exp(item('Tuttu'))).at(-1)).toMatchObject({ kind: 'skip', reason: 'no confidence line' })
  })

  it('the CLI writes nothing without --apply and applies with it', () => {
    const run = (...args: string[]) =>
      execFileSync('npx', ['tsx', 'scripts/vault-merge.ts', 'tests/fixtures/vault-merge-export.json', ...args], { env: { ...process.env, VAULT_DIR: dir }, encoding: 'utf8' })
    const uusi = read('Japanese/Kielioppi/Uusi.md')
    expect(run()).toContain('(dry run)')
    expect(read('Japanese/Kielioppi/Uusi.md')).toBe(uusi)
    expect(read(`${NOTE}Uusi.md`)).toBeNull()
    expect(run('--apply')).toContain('2 notes, 1 status, 1 confidence, 1 skipped')
    expect(read('Japanese/Kielioppi/Uusi.md')).toContain('status: shaky')
    expect(read(`${NOTE}Uusi.md`)).not.toBeNull()
  })

  it('applyMerge edits only the status/confidence lines', () => {
    const before = ['Uusi', 'Tuttu'].map((n) => read(`Japanese/Kielioppi/${n}.md`)!)
    applyMerge(plan(exp(item('Uusi'), item('Tuttu'))), dir, (p, c) => {
      writeFileSync(join(dir, p), c)
    }, read)
    const after = ['Uusi', 'Tuttu'].map((n) => read(`Japanese/Kielioppi/${n}.md`)!)
    for (const [i, b] of before.entries()) {
      const x = b.split('\n'), y = after[i]!.split('\n')
      expect(y).toHaveLength(x.length)
      expect(x.filter((l, j) => l !== y[j])).toHaveLength(1)
    }
    expect(after[0]).toContain('status: shaky')
    expect(after[0]).toContain('status: new in body')
    expect(after[1]).toContain('confidence: 2')
    expect(read(`${NOTE}Uusi.md`)).toContain('type: mistake')
  })

  it('rejects other formats and versions', () => {
    expect(() => parseExport('{"format":"x"}')).toThrow(/not a sidequest vault export/)
    expect(() => parseExport(JSON.stringify({ ...exp(), version: 2 }))).toThrow(/version/)
    expect(() => parseExport('nope')).toThrow(/JSON/)
    expect(parseExport(readFileSync(join(__dirname, '..', 'fixtures', 'vault-merge-export.json'), 'utf8')).items).toHaveLength(3)
  })
})
