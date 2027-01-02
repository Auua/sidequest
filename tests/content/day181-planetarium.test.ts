// Scripted playthrough of the real day181-planetarium quest (content/quests/day181/planetarium.yaml). Day 181, 昼 at
// 市のプラネタリウム (Sat 29 May, the day 梅雨入り is declared; profiles f-f, m-f, m-m; story ruling 7): 美和さん's
// message, the walk in the rain, her late father who loved stars; 「夏の星座と七夕」 at 一時半, two adult tickets typed
// (one ticket → b_one); planning photos during the show is the slip; the 夏の大三角 her father taught her; the 短冊.
// No target of its own; repeats g-mieru-kikoeru and g-tara-ta. No partner, no lesson details, no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day181/planetarium.yaml', 'utf8')
const PROFILES = ['f-f', 'm-f', 'm-m'] as const satisfies readonly Profile[]
const quests = {} as Record<(typeof PROFILES)[number], CompiledQuest>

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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const fresh = (): StoryState => ({
  day: 181,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of PROFILES) quests[p] = await compileFixture(SRC, p)
}, 60000)

const play = (q: CompiledQuest, answer: string, one: boolean, a: 0 | 1, phone: 0 | 2 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'm_msg'])
  expect(nodeOf(r)).toBe('c_reply')
  r.choose(a)
  walk(r, ['m_time', 'walk', 'm_child'])
  expect(nodeOf(r)).toBe('c_father')
  r.choose(a)
  walk(r, ['m_father', 'poster'])
  expect(nodeOf(r)).toBe('type_ticket')
  for (const no of ['お願いします', 'はい', '大人三枚お願いします', '子ども二枚']) expect(r.submit(no), no).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  if (one) walk(r, ['b_one'])
  walk(r, ['paid', 'dome'])
  expect(nodeOf(r)).toBe('c_phone')
  if (phone === 'slip') {
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['m_photo'])
    expect(nodeOf(r)).toBe('c_phone_again')
    r.choose(a)
  } else r.choose(phone)
  walk(r, ['dark', 'k_town', 'k_triangle', 'm_balcony', 'k_tanabata', 'm_tanzaku'])
  expect(nodeOf(r)).toBe('c_wish')
  r.choose(a)
  walk(r, ['morning', 'exit', 'm_thanks', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  for (const g of ['g-mieru-kikoeru', 'g-tara-ta']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day181-planetarium playthrough', () => {
  it.each([
    ['大人二枚、お願いします', false, 0, 0],
    ['二枚ください', false, 1, 2],
    ['大人二人です', false, 0, 'slip'],
    ['一枚ください', true, 1, 'slip'],
  ] as const)('typed %s, choices %s, phone %s: no flags, repeats taught, every profile', (answer, one, a, phone) => {
    for (const p of PROFILES) play(quests[p], answer, one, a, phone)
  })

  it('f-f, m-f, m-m only, on the station slot away at the planetarium at 昼, before the review', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-f', 'm-f', 'm-m'])
    const day = parseDayYaml(readFileSync('content/days/day181.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day181-planetarium')
    expect(day.slots[i]).toEqual({ quest: 'day181-planetarium', location: 'station', away: 'planetarium', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })

  it('the slip: only planning photos has an etiquette note; the retry offers two', () => {
    const opts = choiceOf(quests['f-f'], 'c_phone').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.text.raw).toContain('写真')
    expect(choiceOf(quests['f-f'], 'c_phone_again').options).toHaveLength(2)
  })

  it('the same programme as the f-m quest; no partner and no cooking-lesson details', () => {
    const q = quests['m-f']
    expect(lineOf(q, 'poster').text.raw).toMatch(/夏の星座と七夕.*一時半.*大人　五百円/)
    expect(lineOf(q, 'paid').text.raw).toContain('千円')
    for (const p of PROFILES)
      for (const n of Object.values(quests[p].nodes)) {
        const texts = n.type === 'line' ? [n.text.raw] : n.type === 'choice' ? [n.text?.raw ?? '', ...n.options.map((o) => o.text.raw)] : []
        for (const t of texts) expect(t, p).not.toMatch(/ハルト|ユイ|肉じゃが|料理|レッスン/)
      }
  })

  it('repeats on base lines with no variants', () => {
    const src = parseQuestYaml(SRC)
    for (const [id, g] of [
      ['m_msg', 'g-mieru-kikoeru'],
      ['dark', 'g-mieru-kikoeru'],
      ['k_triangle', 'g-mieru-kikoeru'],
      ['exit', 'g-tara-ta'],
    ] as const) {
      const n = src.nodes[id]
      expect(n && 'variants' in n && n.variants, id).toBeFalsy()
      for (const p of PROFILES) expect(lineOf(quests[p], id).teachIds).toContain(`grammar:${g}`)
    }
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quests['f-f'].nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
