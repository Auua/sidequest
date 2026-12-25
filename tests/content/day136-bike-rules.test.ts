// Scripted playthrough of the real day136-bike-rules quest (content/quests/day136/bike-rules.yaml).
// Day 136, 朝 at home (Wed 14 Apr; all profiles): 佐藤さん sees the new bicycle and goes through the rules (typed: 左側,
// ライト); ringing the bell at walkers is the slip; the walkway notice (ないでください review). Target concessive ながら
// (知りながら, 残念ながら, 我ながら) on every path. No flags.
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
const fresh = (): StoryState => ({
  day: 136,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day136/bike-rules.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

describe('day136-bike-rules playthrough', () => {
  it.each([
    [0, '左側です', 'ライトをつけます'],
    [1, '道の左', 'ライト'],
  ] as const)('pick %i, typed %s / %s; no flags; ながら and ないでください taught', (pick, side, light) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['morning', 'sato_hello'])
    r.choose(pick)
    walk(r, ['sato_sticker', 'sato_news'])
    expect(nodeOf(r)).toBe('side_q')
    expect(r.submit('右側です')).toEqual({ correct: false })
    expect(r.submit(side)).toEqual({ correct: true })
    walk(r, ['sato_left', 'sato_nagara', 'think_earphones'])
    expect(nodeOf(r)).toBe('light_q')
    expect(r.submit('ベル')).toEqual({ correct: false })
    expect(r.submit(light)).toEqual({ correct: true })
    walk(r, ['sato_helmet', 'sato_sidewalk'])
    r.choose(pick)
    walk(r, ['sato_good', 'sato_sign', 'sign', 'move', 'sato_roof', 'sato_time', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    for (const g of ['g-nagara-gyakusetsu', 'g-naide-kudasai']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: ringing the bell at walkers gets a note, then only the two good answers', () => {
    const opts = choiceOf(quest, 'sidewalk').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('ベルを鳴らして')
    const r = new QuestRunner({ ...quest, start: 'sidewalk' }, fresh())
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['bell_slip'])
    expect(nodeOf(r)).toBe('sidewalk_again')
    expect(choiceOf(quest, 'sidewalk_again').options).toHaveLength(2)
    for (const i of [0, 1]) {
      const s = new QuestRunner({ ...quest, start: 'sidewalk_again' }, fresh())
      s.choose(i)
      expect(nodeOf(s)).toBe('sato_good')
    }
  })

  it('targets and rules in the text', () => {
    expect(lineOf(quest, 'sato_nagara').text.raw).toContain('危ないと知りながら')
    expect(lineOf(quest, 'sato_roof').text.raw).toContain('残念ながら')
    expect(lineOf(quest, 'close').text.raw).toContain('我ながら')
    expect(lineOf(quest, 'sign').text.raw).toContain('止めないでください')
    expect(lineOf(quest, 'sato_left').text.raw).toContain('二人乗り')
    expect(lineOf(quest, 'sato_helmet').text.raw).toContain('ヘルメット')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    minimums(quest)
  }, 60000)

  it('day136.yaml: home 朝 first, review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day136.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day136-bike-rules', location: 'home', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
