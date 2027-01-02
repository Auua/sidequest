// Scripted playthrough of the real day217-umeshu quest (content/quests/day217/umeshu.yaml) with QuestRunner.
// Day 217, 昼 at ハルトの実家 (Sun 4 July; f-m only): 梅酒 with ハルト's mother from 十一時; the player must leave at
// 二時 for 佐藤さん's jam at 三時 (saying yes and leaving it for later is the slip); 青梅・氷砂糖・ホワイトリカー; wash
// then take off the ヘタ; dry before the jar; his father under the plum tree with the navy umbrella; typed: 十月 (秋 is a
// branch). Repeats g-kara-tsukurareru, g-te-kara, g-kute-de. Partner +1 at the end; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day217/umeshu.yaml', 'utf8')
const TARGETS = ['g-kara-tsukurareru', 'g-te-kara', 'g-kute-de']
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 217,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (stay: 0 | 1 | 'slip', a: 0 | 1, typed: string, aki: boolean) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'mom_hi', 'mom_stay'])
  expect(nodeOf(r)).toBe('c_stay')
  if (stay === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_stay_again')
    r.choose(a)
  } else r.choose(stay)
  walk(r, ['mom_ok', 'n_table', 'mom_kara', 'mom_small', 'mom_steps', 'n_heta', 'partner_kakari', 'mom_dry', 'n_rain', 'partner_kasa', 'dad_in'])
  r.choose(a)
  walk(r, ['dad_reply', 'n_layer'])
  expect(nodeOf(r)).toBe('q_when')
  for (const wrong of ['九月', '十一月', '来年']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (aki) walk(r, ['mom_aki'])
  walk(r, ['mom_oct', 'label', 'mom_come'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day217-umeshu playthrough', () => {
  it.each([
    [0, 0, '十月', false],
    [1, 1, '十月ごろです', false],
    [0, 'slip', '秋', true],
    [1, 'slip', '十月の初めですね', false],
  ] as const)('a %s, stay %s, typed %s: targets taught, partner +1, no flags', (a, stay, typed, aki) => {
    const r = play(stay, a, typed, aki)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('is f-m only, unreviewed or ai-checked', () => {
    const p = parseQuestYaml(SRC)
    expect(p.profiles).toEqual(['f-m'])
    expect(['unreviewed', 'ai-checked']).toContain(p.review)
  })

  it('teaches each target on two or more nodes', () => {
    const where: Record<string, string[]> = {
      'g-kara-tsukurareru': ['mom_kara', 'mom_oct'],
      'g-te-kara': ['mom_ok', 'mom_steps', 'mom_dry'],
      'g-kute-de': ['mom_small', 'dad_reply'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = quest.nodes[id]
        expect(n && 'teachIds' in n ? n.teachIds : [], `${id} ${g}`).toContain(`grammar:${g}`)
      }
  })

  it('slip: saying yes gets a note, then only the two early-leave replies', () => {
    const opts = choiceOf('c_stay').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf('c_stay_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('keeps the day consistent: leaves at 二時 for the 三時 jam, no rain', () => {
    const body = SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')
    expect(body).toContain('二時には')
    expect(body).not.toContain('一時半')
    expect(body).toContain('三時')
    const texts = Object.values(quest.nodes).map((n) => ('text' in n ? JSON.stringify(n.text) : '')).join('\n')
    expect(texts).toContain('紺')
    expect(texts).not.toMatch(/雨が降り|雨の音|雨は|雨がやん/)
  })

  it('day217.yaml: umeshu is the first slot, station away haruto-home 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day217.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day217-umeshu', location: 'station', away: 'haruto-home', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
