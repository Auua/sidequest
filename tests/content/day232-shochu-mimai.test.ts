// Scripted playthrough of the real day232-shochu-mimai quest (content/quests/day232/shochu-mimai.yaml) with QuestRunner.
// Day 232, 昼 at home (Mon 19 July, 海の日; all profiles): the player writes a 暑中見舞い to おばあちゃん on a 金魚
// picture postcard. Opening with 「拝啓」 is the slip. The お盆 souvenir (not tracked). No stamp: she posts it tomorrow.
// Targets g-gyouji-ni and g-sa-meishi on nodes every profile sees. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day232/shochu-mimai.yaml', 'utf8')
const TARGETS: Record<string, string[]> = {
  'g-gyouji-ni': ['n_kinchaku', 'n_omiyage', 'card'],
  'g-sa-meishi': ['n_heat', 'card'],
}
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 232,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, start: 0 | 1 | 'slip', again: 0 | 1, gift: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_card', 'n_tablet', 'n_kinchaku'])
  expect(nodeOf(r)).toBe('c_start')
  if (start === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_note'])
    expect(nodeOf(r)).toBe('c_start_again')
    r.choose(again)
  } else r.choose(start)
  walk(r, ['n_heat', 'n_health', 'n_omiyage'])
  expect(nodeOf(r)).toBe('c_omiyage')
  r.choose(gift)
  walk(r, ['card', 'n_read', 'n_stamp', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day232-shochu-mimai playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 1],
    ['slip', 1, 0],
  ] as const)('start %s (again %s), gift %s: every target taught, no flags', (start, again, gift) => {
    for (const q of quests) {
      const r = play(q, start, again, gift)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of Object.keys(TARGETS)) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = quests[0] as CompiledQuest
    for (const [g, ids] of Object.entries(TARGETS))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'n_kinchaku')).toContain('お別れにくれた')
    expect(textOf(fm, 'n_omiyage')).toContain('お土産に')
    expect(textOf(fm, 'n_heat')).toContain('暑さ')
    expect(textOf(fm, 'card')).toContain('この暑さ')
    expect(textOf(fm, 'card')).toContain('お礼に')
  })

  it('the card: written style, opens with 暑中お見舞い申し上げます, お盆に帰ります, 盛夏; no stamp yet', () => {
    const fm = quests[0] as CompiledQuest
    const card = fm.nodes.card
    expect(card?.type === 'line' && card.style).toBe('document')
    const t = textOf(fm, 'card')
    expect(t.startsWith('暑中お見舞い申し上げます。')).toBe(true)
    expect(t).not.toContain('拝啓')
    expect(t).toContain('お盆には帰ります')
    expect(t).toContain('令和九年　盛夏')
    expect(textOf(fm, 'n_omiyage')).toContain('あと二十五日')
    expect(textOf(fm, 'close')).toContain('八十五円')
    expect(textOf(fm, 'close')).toContain('郵便局')
  })

  it('slip: 「拝啓」 gets a note, then only the right opening', () => {
    const fm = quests[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_start').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('拝啓')
    const again = choiceOf(fm, 'c_start_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).toContain('暑中お見舞い申し上げます')
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day232.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day232.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day232-shochu-mimai', location: 'home', time: '昼' })
  })
})
