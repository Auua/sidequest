// Scripted playthrough of the real day125-moving-in quest (content/quests/day125/moving-in.yaml).
// Day 125, 夕方 at グリーンハイツ (Sat 3 Apr, the storm; all profiles): 藤井さん moves into 206; stepping in with wet
// shoes is the slip; typed: cardboard goes out on the first/third Wednesday. Targets も～ば～も and にしても／にしろ taught on
// every path. No flags; fujii +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = (q: CompiledQuest) => {
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 125,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day125/moving-in.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-m')
}, 60000)

describe('day125-moving-in playthrough', () => {
  it.each([
    [0, '第一・第三水曜日です'],
    [1, '来週の水曜日です'],
  ] as const)('pick %i, typed %s; fujii +1, no flags, both targets taught', (pick, trash) => {
    for (const q of [quest, other]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['open', 'yama_door', 'yama_nishitemo'])
      r.choose(pick)
      walk(r, ['entrance', 'fujii_hi', 'fujii_few', 'yama_stairs', 'carry'])
      r.choose(pick)
      walk(r, ['room', 'wet', 'yama_nishiro', 'fujii_anyway', 'gift'])
      r.choose(pick)
      walk(r, ['fujii_trash', 'notice'])
      expect(nodeOf(r)).toBe('trash_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('金曜日です')).toEqual({ correct: false })
      expect(r.submit(trash)).toEqual({ correct: true })
      walk(r, ['yama_rule', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ fujii: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-mo-ba-mo')
      expect(r.state.taughtToday).toContain('grammar:g-ni-shite-mo')
    }
  })

  it('slip: wet shoes in the room get a note, then only the two apologies', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'door206').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('靴のまま')
      const r = new QuestRunner({ ...q, start: 'door206' }, fresh())
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['shoe_slip'])
      expect(nodeOf(r)).toBe('shoe_again')
      expect(choiceOf(q, 'shoe_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = new QuestRunner({ ...q, start: 'shoe_again' }, fresh())
        s.choose(i)
        expect(nodeOf(s)).toBe('room')
      }
    }
  })

  it('targets and canon in the text', () => {
    expect(lineOf(other, 'yama_nishitemo').text.raw).toContain('それにしても、ひどい雨ね。雨にしても')
    expect(lineOf(other, 'fujii_few').text.raw).toContain('荷物も少なければ、家具もほとんどない')
    expect(lineOf(other, 'room').text.raw).toContain('駅も近ければ、会社も近い')
    expect(lineOf(other, 'yama_nishiro').text.raw).toContain('段ボールにしろ、布団にしろ')
    expect(lineOf(other, 'fujii_anyway').text.raw).toContain('何にしても')
    expect(lineOf(other, 'notice').text.raw).toContain('資源ゴミ（古紙・古着）　第１・第３水曜日')
    expect(lineOf(other, 'yama_rule').text.raw).toContain('七日の水曜日')
    expect(lineOf(other, 'gift').text.raw).toContain('つまらないものですが')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    minimums(quest)
  }, 60000)

  it('day125.yaml: home 夕方 after the gift shop', () => {
    const day = parseDayYaml(readFileSync('content/days/day125.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day125-moving-in', location: 'home', time: '夕方' })
  })
})
