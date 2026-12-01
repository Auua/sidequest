import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { loadVault, matchWord, vaultDir } from '../../scripts/lib/vault'

const FIXTURE = join(__dirname, '..', 'fixtures', 'vault')
let tmp = ''
beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), 'vault-'))
})
afterEach(() => rmSync(tmp, { recursive: true, force: true }))

const idx = () => join(tmp, '.cc', 'index')
function write(manifest: object, shards: Record<string, string>) {
  mkdirSync(idx(), { recursive: true })
  writeFileSync(join(idx(), 'manifest.json'), JSON.stringify(manifest))
  for (const [n, t] of Object.entries(shards)) writeFileSync(join(idx(), n), t)
}
const manifest = (extra: object = {}) => ({ schemaVersion: 1, shards: { grammar: ['grammar.000.jsonl'], vocab: ['vocab.000.jsonl'], verb: [] }, ...extra })
const rec = (path: string, extra: object = {}) => JSON.stringify({ path, ja: 'x', ...extra })

describe('vault index', () => {
  it('loads grammar, vocab and verb from the fixture', () => {
    const v = loadVault(FIXTURE)
    expect(v.grammar.size).toBe(4)
    expect(v.words.size).toBe(6)
    expect(v.words.get('食べる')?.status).toBe('known')
    expect(v.words.get('かける (電話)')?.head).toBe('かける')
    expect(v.words.get('110番')?.reading).toBe('110ばん')
    expect(v.grammar.get('Vてもいいです・Vてはいけません (lupa ja kielto)')?.status).toBe('shaky')
  })

  it('vaultDir prefers the environment over .env.local and returns null when unset', () => {
    expect(vaultDir({ VAULT_DIR: '/a' }, { VAULT_DIR: '/b' })).toBe('/b')
    expect(vaultDir({ VAULT_DIR: '/a' }, {})).toBe('/a')
    expect(vaultDir({}, {})).toBeNull()
    expect(vaultDir({ VAULT_DIR: '/a' }, { VAULT_DIR: '' })).toBeNull()
  })

  it('errors clearly when the manifest is missing', () => {
    expect(() => loadVault(tmp)).toThrow(/\.cc\/index\/manifest\.json/)
  })

  it('rejects an unknown schemaVersion', () => {
    write(manifest({ schemaVersion: 2 }), {})
    expect(() => loadVault(tmp)).toThrow(/schemaVersion 2/)
  })

  it('reports a bad JSON line with its shard and line number', () => {
    write(manifest(), { 'grammar.000.jsonl': `${rec('a/A.md')}\n{oops\n`, 'vocab.000.jsonl': '' })
    expect(() => loadVault(tmp)).toThrow(/grammar\.000\.jsonl:2/)
  })

  it('names a shard the manifest lists but that is missing', () => {
    write(manifest(), { 'grammar.000.jsonl': '' })
    expect(() => loadVault(tmp)).toThrow(/vocab\.000\.jsonl listed in manifest but missing: .*vocab\.000\.jsonl/)
  })

  it('rejects a duplicate id within a type, naming both paths', () => {
    write(manifest(), { 'grammar.000.jsonl': `${rec('one/A.md')}\n${rec('two/A.md')}\n`, 'vocab.000.jsonl': '' })
    expect(() => loadVault(tmp)).toThrow(/one\/A\.md.*two\/A\.md/)
    write(manifest(), { 'grammar.000.jsonl': '', 'vocab.000.jsonl': `${rec('one/B.md')}\n${rec('two/B.md')}\n` })
    expect(() => loadVault(tmp)).toThrow(/one\/B\.md.*two\/B\.md/)
  })

  it('keeps the verb record when a word is in both vocab and verb', () => {
    write(manifest({ shards: { grammar: [], vocab: ['vocab.000.jsonl'], verb: ['verb.000.jsonl'] } }), {
      'vocab.000.jsonl': rec('Sanat/飛ぶ.md', { reading: 'とぶ' }) + '\n',
      'verb.000.jsonl': rec('Verbit/飛ぶ.md', { reading: 'とぶ' }) + '\n',
    })
    const v = loadVault(tmp)
    expect(v.words.size).toBe(1)
    expect(v.words.get('飛ぶ')?.path).toBe('Verbit/飛ぶ.md')
    expect(v.aliases).toEqual([{ id: '飛ぶ', kept: 'Verbit/飛ぶ.md', dropped: 'Sanat/飛ぶ.md' }])
  })

  it('allows the same id across grammar and words', () => {
    write(manifest(), { 'grammar.000.jsonl': rec('g/A.md') + '\n', 'vocab.000.jsonl': rec('v/A.md') + '\n' })
    const v = loadVault(tmp)
    expect(v.grammar.has('A')).toBe(true)
    expect(v.words.has('A')).toBe(true)
  })

  it('treats a missing or unknown status as new', () => {
    write(manifest(), {
      'grammar.000.jsonl': `${rec('g/A.md')}\n${rec('g/B.md', { status: 'weird' })}\n`,
      'vocab.000.jsonl': '',
    })
    const v = loadVault(tmp)
    expect(v.grammar.get('A')?.status).toBe('new')
    expect(v.grammar.get('B')?.status).toBe('new')
  })
})

describe('matchWord', () => {
  const v = loadVault(FIXTURE)
  it('matches 食べる by base and reading', () => {
    expect(matchWord(v, '食べる', 'たべる')?.id).toBe('食べる')
    expect(matchWord(v, '食べる', 'タベル')?.id).toBe('食べる')
  })
  it('rejects a same-head word with a different reading', () => {
    expect(matchWord(v, '食べる', 'くべる')).toBeUndefined()
    expect(matchWord(v, '食べる', undefined)).toBeUndefined()
  })
  it('matches a sense-tagged title (かける (電話)) by its head', () => {
    expect(matchWord(v, 'かける', 'かける')?.id).toBe('かける (電話)')
  })
})
