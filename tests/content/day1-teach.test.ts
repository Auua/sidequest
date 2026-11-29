// R22: a review card's sentence is the node's own text, so every teach word of every real quest must be in it.
import { readdirSync, readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const files = readdirSync('content/quests/day1').filter((f) => f.endsWith('.yaml'))
const quests: CompiledQuest[] = []

beforeAll(async () => {
  for (const f of files) {
    const yaml = readFileSync(`content/quests/day1/${f}`, 'utf8')
    quests.push(await compileFixture(yaml, parseQuestYaml(yaml).profiles[0]))
  }
}, 60000)

describe('teach words (all day 1 quests)', () => {
  it('every teach word is a token of its own node text', () => {
    const missing: string[] = []
    for (const q of quests) {
      for (const [id, n] of Object.entries(q.nodes)) {
        if (n.type === 'branch' || n.type === 'end') continue
        for (const t of n.teachIds) {
          if (!t.startsWith('word:')) continue
          const w = t.slice(5)
          if (!n.text?.tokens.some((k) => k.base === w || k.surface === w)) missing.push(`${q.id}/${id}: ${w}`)
        }
      }
    }
    expect(missing).toEqual([])
  })
})
