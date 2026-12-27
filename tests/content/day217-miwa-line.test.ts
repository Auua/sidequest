// Scripted playthrough of the real day217-miwa-line quest (content/quests/day217/miwa-line.yaml) with QuestRunner.
// Day 217, 昼 at home (Sun 4 July; f-f, m-f, m-m; phone): 美和さん can't come to the jam at three — her 公民館 cooking
// class, second session (アジ, 三枚におろす, 南蛮漬け); she drops in at her mother's at about five and makes a portion
// for the player; a flat 「私の分は、大丈夫です」 is the slip. Repeats g-te-kara and g-kute-de. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day217/miwa-line.yaml', 'utf8')
const PROFILES = ['f-f', 'm-f', 'm-m'] as const
const quests: CompiledQuest[] = []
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n ? JSON.stringify(n.text) : ''
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, a: 0 | 1, offer: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'm_hi', 'm_class'])
  r.choose(a)
  walk(r, ['m_why', 'm_dish', 'photo', 'm_scared'])
  r.choose(a)
  walk(r, ['m_offer'])
  expect(nodeOf(r)).toBe('c_offer')
  if (offer === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_offer_again')
    r.choose(a)
  } else r.choose(offer)
  walk(r, ['m_after', 'm_bye'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day217-miwa-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, offer %s: targets taught, no flags', (a, offer) => {
    for (const q of quests) {
      const r = play(q, a, offer)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-te-kara', 'g-kute-de']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('is for the other profiles only, phone, unreviewed or ai-checked', () => {
    const p = parseQuestYaml(SRC)
    expect(p.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(p.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(p.review)
  })

  it('targets sit on nodes with the same text in every profile', () => {
    const where: Record<string, string[]> = { 'g-te-kara': ['m_dish', 'm_offer'], 'g-kute-de': ['m_scared'] }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(new Set(quests.map((q) => textOf(q, id))).size, id).toBe(1)
      }
  })

  it('美和 is not at the jam: a cooking class from 一時 to 四時, then her mother at about five', () => {
    const body = SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')
    expect(body).toContain('一時〜四時')
    expect(body).toContain('五時ごろ寄る')
    expect(body).not.toContain('ハルト')
  })

  it('slip: a flat decline gets a note, then only the two kind replies', () => {
    const n = quests[0]!.nodes.c_offer
    if (n?.type !== 'choice') throw new Error('c_offer is not a choice')
    expect(n.options.filter((o) => o.etiquette).length).toBe(1)
    expect(n.options[2]?.etiquette).toBeDefined()
    const again = quests[0]!.nodes.c_offer_again
    if (again?.type !== 'choice') throw new Error('c_offer_again is not a choice')
    expect(again.options).toHaveLength(2)
    for (const o of again.options) expect(o.etiquette).toBeUndefined()
  })

  it('day217.yaml: miwa-line is the second slot, home 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day217.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day217-miwa-line', location: 'home', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
