import type { CharactersSource } from '../../src/content/schema'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildContent } from '../../scripts/lib/pipeline'
import { loadVault } from '../../scripts/lib/vault'
import { fixtureCtx } from '../helpers/compile'

const VAULT_ID = 'Vてもいいです・Vてはいけません (lupa ja kielto)'
const ctxOf = async (grammarIds: Set<string>, characters: CharactersSource) => ({ ...(await fixtureCtx()), grammarIds, characters })

function tempContent(vault?: string): string {
  const root = mkdtempSync(join(tmpdir(), 'sq-content-'))
  writeFileSync(join(root, 'characters.yaml'), 'characters: {}\npartner:\n  male: { name: ハルト }\n  female: { name: ユイ }\n')
  mkdirSync(join(root, 'grammar'))
  writeFileSync(
    join(root, 'grammar', 'g-tai.yaml'),
    `id: g-tai\n${vault ? `vault: ${JSON.stringify(vault)}\n` : ''}title: 〜たい\npattern: 〜たい\nja: したいことです。\nen: want to\nexamples:\n  - { ja: 袋を利用します。, en: I use a bag. }\n`,
  )
  return root
}

describe('content pipeline', () => {
  it('emits the dictionary entries used by grammar examples', async () => {
    const build = await buildContent(tempContent(), async (grammarIds, characters) => ({ ...(await fixtureCtx()), grammarIds, characters }))
    expect(build.issues).toEqual([])
    const ex = build.grammar['g-tai']?.exampleTexts[0]
    const ids = (ex?.tokens ?? []).flatMap((t) => (t.dictId ? [t.dictId] : []))
    expect(ids.length).toBeGreaterThan(0)
    for (const id of ids) expect(build.grammarDict[id]?.id).toBe(id)
    expect(Object.values(build.grammarDict).some((e) => e.kana.includes('ふくろ'))).toBe(true)
  })

  describe('places', () => {
    const questWith = (backdrop: string) => `id: pq
title: テスト
review: unreviewed
start: a
nodes:
  a:
    type: line
    backdrop: ${backdrop}
    text: 水です。
    source: authored
    hints: { ja: 水。, note: 水です。, en: x }
    next: z
  z:
    type: end
`
    const setup = (backdrop: string, away: string) => {
      const root = tempContent()
      mkdirSync(join(root, 'quests'))
      mkdirSync(join(root, 'days'))
      writeFileSync(join(root, 'places.yaml'), 'places:\n  aquarium: { name: 水族館 }\n')
      writeFileSync(join(root, 'quests', 'pq.yaml'), questWith(backdrop))
      writeFileSync(join(root, 'days', 'day1.yaml'), `day: 1\ntitle: x\nslots:\n  - { quest: pq, location: station, time: 昼, away: ${away} }\n`)
      return root
    }

    it('known places pass and are emitted', async () => {
      const build = await buildContent(setup('aquarium', 'aquarium'), ctxOf)
      expect(build.issues.filter((i) => i.level === 'error')).toEqual([])
      expect(build.places).toEqual({ aquarium: { name: '水族館' } })
    })

    it('an unknown away place is an error naming it', async () => {
      const build = await buildContent(setup('aquarium', 'nowhere'), ctxOf)
      expect(build.issues).toContainEqual(expect.objectContaining({ level: 'error', message: expect.stringContaining('nowhere') }))
    })

    it('an unknown backdrop is an error naming it', async () => {
      const build = await buildContent(setup('nowhere', 'aquarium'), ctxOf)
      expect(build.issues).toContainEqual(expect.objectContaining({ level: 'error', nodeId: 'a', message: expect.stringContaining('nowhere') }))
    })
  })

  describe('vault links', () => {
    const vault = loadVault(join(__dirname, '..', 'fixtures', 'vault'))

    it('a grammar note linked to a missing vault id is an error', async () => {
      const build = await buildContent(tempContent('nope'), ctxOf, vault)
      expect(build.issues).toContainEqual(expect.objectContaining({ level: 'error', message: expect.stringMatching(/vault id "nope" not found/) }))
    })

    it('vault links are skipped without a vault', async () => {
      const build = await buildContent(tempContent('nope'), ctxOf, null)
      expect(build.issues).toEqual([])
      expect(build.vaultOn).toBe(false)
      expect(Object.keys(build.vaultLinks).filter((k) => k.startsWith('grammar:'))).toEqual([])
    })

    it("vaultLinks maps grammar:<id> to the note's vault id", async () => {
      const build = await buildContent(tempContent(VAULT_ID), ctxOf, vault)
      expect(build.issues).toEqual([])
      expect(build.vaultOn).toBe(true)
      expect(build.vaultLinks).toEqual({ 'grammar:g-tai': VAULT_ID })
    })
  })

  describe('vault-known words', () => {
    const vault = loadVault(join(__dirname, '..', 'fixtures', 'vault'))
    const quest = `id: vk
title: テスト
review: unreviewed
start: a
nodes:
  a:
    type: line
    speaker: 店員
    text: 食べるのは水です。地です。
    source: authored
    hints: { ja: 食べる。, note: 地です。, en: x }
    next: z
  z:
    type: end
`
    it('lists known words only and links every matched word', async () => {
      const root = tempContent()
      mkdirSync(join(root, 'quests'))
      writeFileSync(join(root, 'quests', 'vk.yaml'), quest)
      const build = await buildContent(root, ctxOf, vault)
      const known = build.quests[0]!.byProfile.get('f-m')!.quest.vaultKnown
      expect(known).toContain('食べる')
      expect(known).toContain('地')
      expect(known).not.toContain('水')
      expect(build.vaultLinks['word:食べる']).toBe('食べる')
      expect(build.vaultLinks['word:水']).toBe('水')
    })

    it('is empty without a vault', async () => {
      const root = tempContent()
      mkdirSync(join(root, 'quests'))
      writeFileSync(join(root, 'quests', 'vk.yaml'), quest)
      const build = await buildContent(root, ctxOf, null)
      expect(build.quests[0]!.byProfile.get('f-m')!.quest.vaultKnown).toEqual([])
    })
  })
})
