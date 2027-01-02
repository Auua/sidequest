// Popup scan: the causative せる／させる links to no entry, and no compiled token links to an entry "never meant in
// this game" (SUSPECT_ENTRIES). Uses the real JMdict (npm run fetch-data); skipped when data/raw is missing.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { loadDictIndex, type DictIndex } from '../../src/lang/dict'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'
import { compileFixtureResult } from '../helpers/compile'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
let build: ContentBuild
let dict: DictIndex

beforeAll(async () => {
  if (!hasData) return
  dict = await loadDictIndex()
  build = await fullBuild()
}, 120000)

const quest = (text: string) => `
id: fixture-popup
title: テスト
review: unreviewed
start: a
nodes:
  a:
    type: line
    text: ${text}
    source: authored
    hints: { ja: はい。, note: はい。, en: Yes. }
    next: z
  z:
    type: end
`

describe.skipIf(!hasData)('popup scan (real JMdict)', () => {
  it.each(['食べさせて', '行かせる', '待たせてください'])('causative in %s links to no 競る', async (text) => {
    const n = (await compileFixtureResult(quest(text), 'f-m', { dict })).quest.nodes.a
    if (n?.type !== 'line' || !n.text) throw new Error('no line')
    const ids = n.text.tokens.flatMap((t) => (t.dictId ? [t.dictId] : []))
    expect(ids).not.toContain('1234050')
    const causative = n.text.tokens.filter((t) => t.base === 'せる' || t.base === 'させる')
    expect(causative.length).toBeGreaterThan(0)
    expect(causative.every((t) => t.dictId === undefined)).toBe(true)
  })

  it.each(['見せる', '寄せる', '任せる'])('%s keeps its dictionary link', async (text) => {
    const n = (await compileFixtureResult(quest(text), 'f-m', { dict })).quest.nodes.a
    if (n?.type !== 'line' || !n.text) throw new Error('no line')
    expect(n.text.tokens.some((t) => t.dictId !== undefined)).toBe(true)
  })

  it('a kana ひく without a pin warns popup-suspect; a pin silences it', async () => {
    const text = '風邪をひかないでね。'
    const warns = async (top: string) =>
      (await compileFixtureResult(quest(text).replace('start: a\n', `${top}start: a\n`), 'f-m', { dict })).issues.some((i) => i.message.includes('popup-suspect'))
    expect(await warns('')).toBe(true)
    expect(await warns('senses:\n  ひく: { id: 1169250, sense: 6 }\n')).toBe(false)
  })

  it('no popup-suspect warning in any quest, news item or grammar note', () => {
    const hits = build.issues.filter((i) => i.message.includes('popup-suspect'))
    expect(hits.map((i) => `${i.questId ?? ''}/${i.nodeId ?? ''} ${i.message}`)).toEqual([])
  })
})
