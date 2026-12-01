import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { expandAccept, parseQuestYaml, ALL_PROFILES } from '../../src/content/schema'
import { exportReviewMarkdown } from '../../src/content/review'
import { compileFixture } from '../helpers/compile'

const hints = `{ ja: いりますか？, note: 「ご利用」は「使う」の丁寧な言い方。, en: "Do you need a bag?" }`
const quest = (accept: string, extra = '') => `
id: grid-test
title: grid
review: unreviewed
start: ask
nodes:
  ask:
    type: input
    speaker: 店員
    text: 袋はご利用ですか？
    source: authored
    hints: ${hints}
    accept: ${accept}
    next: done
${extra}
  done:
    type: end
`

describe('accept grids: schema', () => {
  it('accepts a grid next to plain answers, including an empty prefix', () => {
    const q = parseQuestYaml(quest(`[大丈夫です, { prefix: ["", はい、], core: [お願いします, 結構です] }]`))
    const n = q.nodes.ask
    expect(n?.type === 'input' && n.accept).toEqual(['大丈夫です', { prefix: ['', 'はい、'], core: ['お願いします', '結構です'] }])
  })

  it('rejects empty prefix/core lists, {player}, missing keys and unknown keys', () => {
    expect(() => parseQuestYaml(quest(`[{ prefix: [], core: [はい] }]`))).toThrow()
    expect(() => parseQuestYaml(quest(`[{ prefix: [""], core: [] }]`))).toThrow()
    expect(() => parseQuestYaml(quest(`[{ prefix: [""], core: ["{player}です"] }]`))).toThrow(/{player}/)
    expect(() => parseQuestYaml(quest(`[{ prefix: ["{player}、"], core: [はい] }]`))).toThrow(/{player}/)
    expect(() => parseQuestYaml(quest(`[{ core: [はい] }]`))).toThrow()
    expect(() => parseQuestYaml(quest(`[{ prefix: [""], core: [はい], x: 1 }]`))).toThrow()
  })

  it('accepts grids in branches and variants', () => {
    const extra = `    branches:\n      - { accept: [{ prefix: ["", はい、], core: [いいえ] }], next: done }\n    variants:\n      - { when: { player: female }, accept: [{ prefix: [""], core: [お願いします] }] }`
    expect(() => parseQuestYaml(quest(`[はい]`, extra))).not.toThrow()
  })
})

describe('accept grids: expansion', () => {
  it('expands prefix × core, keeps plain strings, drops duplicates, honours the empty prefix', () => {
    expect(
      expandAccept(['はい', { prefix: ['', 'はい、'], core: ['お願いします', '結構です'] }, 'はい、結構です']),
    ).toEqual(['はい', 'お願いします', '結構です', 'はい、お願いします', 'はい、結構です'])
  })

  it('compiles a grid to the same CompiledAnswers as the hand-expanded list', async () => {
    const grid = await compileFixture(quest(`[{ prefix: ["", はい、], core: [お願いします, 結構です] }, 大丈夫です]`))
    const flat = await compileFixture(quest(`[お願いします, 結構です, はい、お願いします, はい、結構です, 大丈夫です]`))
    const a = grid.nodes.ask
    const b = flat.nodes.ask
    if (a?.type !== 'input' || b?.type !== 'input') throw new Error('not input')
    expect(a.accept.map((x) => x.raw)).toEqual(b.accept.map((x) => x.raw))
    expect(a.accept.map((x) => x.readingNorm)).toEqual(b.accept.map((x) => x.readingNorm))
  })

  it('expands grids in branches and variants', async () => {
    const extra = `    branches:\n      - { accept: [{ prefix: ["", はい、], core: [いいえ] }], next: done }\n    variants:\n      - { when: { player: female }, accept: [{ prefix: ["", そう、], core: [お願いします] }] }`
    const q = await compileFixture(quest(`[はい]`, extra), 'f-m')
    const n = q.nodes.ask
    if (n?.type !== 'input') throw new Error('not input')
    expect(n.accept.map((x) => x.raw)).toEqual(['お願いします', 'そう、お願いします'])
    expect(n.branches?.[0]?.accept.map((x) => x.raw)).toEqual(['いいえ', 'はい、いいえ'])
  })
})

describe('accept grids: review export', () => {
  it('shows the compact form, not the expansion', async () => {
    const q = await compileFixture(quest(`[大丈夫です, { prefix: ["", はい、, すみません、], core: [お願いします, 結構です] }]`))
    const md = exportReviewMarkdown(q)
    expect(md).toContain('大丈夫です')
    expect(md).toContain('prefix {∅, はい、, すみません、} × core {お願いします, 結構です} (6 answers)')
    expect(md).not.toContain('すみません、結構です')
    // readings of the diagonal (prefix[0]+core[j], prefix[i]+core[0]): 結構です, お願いします, はい、お願いします, すみません、お願いします
    const acc = md.split('\n').find((l) => l.startsWith('| ask (accept)'))!
    expect(acc.split(' | ')[3]!.split(' / ')).toHaveLength(1 + 4)
  })
})

// Converting a hand-expanded list to a grid must not change what is accepted. The snapshot (count + sha256 of the
// sorted raw answers per node/branch/profile) was taken from the hand-expanded quests before they were converted.
// NEVER regenerate it (UPDATE_ACCEPT_SNAPSHOT) after conversion: that would make the test compare the grids with themselves.
const SNAPSHOT = 'tests/content/fixtures/accept-sets.json'
const QUESTS = ['day2/code-review', 'day2/date-plan', 'day2/leaving', 'day2/parcel', 'day3/noise']

describe('accept grids: converted quests accept exactly what they did', () => {
  it('matches the pre-conversion answer sets', async () => {
    const got: Record<string, { n: number; sha: string }> = {}
    for (const f of QUESTS) {
      const src = parseQuestYaml(readFileSync(`content/quests/${f}.yaml`, 'utf8'))
      for (const profile of ALL_PROFILES) {
        const q = await compileFixture(readFileSync(`content/quests/${f}.yaml`, 'utf8'), profile)
        for (const [id, n] of Object.entries(q.nodes)) {
          if (n.type !== 'input') continue
          const sets = [['', n.accept] as const, ...(n.branches ?? []).map((b, i) => [`#${i}`, b.accept] as const)]
          for (const [suffix, acc] of sets) {
            const raws = acc.map((a) => a.raw).sort()
            got[`${src.id}/${profile}/${id}${suffix}`] = { n: raws.length, sha: createHash('sha256').update(raws.join('\n')).digest('hex').slice(0, 16) }
          }
        }
      }
    }
    if (process.env.UPDATE_ACCEPT_SNAPSHOT) writeFileSync(SNAPSHOT, JSON.stringify(got, null, 1) + '\n')
    expect(got).toEqual(JSON.parse(readFileSync(SNAPSHOT, 'utf8')))
  }, 120000)
})
