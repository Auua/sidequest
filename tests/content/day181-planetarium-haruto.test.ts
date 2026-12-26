// Scripted playthrough of the real day181-planetarium-haruto quest (content/quests/day181/planetarium-haruto.yaml). Day
// 181, 昼 at 市のプラネタリウム (Sat 29 May, the day 梅雨入り is declared; profile f-m; story ruling 7): 「夏の星座と七夕」
// at 一時半; two adult tickets typed (one ticket → b_one); saying 「知ってる！」 out loud in the dome is the slip; the
// 夏の大三角, 織姫と彦星 (Tatoeba line); ハルト: 年に一回しか会えないって、きついよな (partner +1); out into heavier rain
// under her navy umbrella with the sky inside. No target of its own; repeats g-mieru-kikoeru and g-tara-ta. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day181/planetarium-haruto.yaml', 'utf8')
let q: CompiledQuest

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
const lineOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (id: string) => {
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
  q = await compileFixture(SRC, 'f-m')
}, 60000)

const play = (answer: string, one: boolean, a: 0 | 1, whisper: 0 | 2 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'h_rain', 'poster', 'window'])
  expect(nodeOf(r)).toBe('type_ticket')
  for (const no of ['お願いします', 'はい', '大人三枚お願いします', '子ども二枚']) expect(r.submit(no), no).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  if (one) walk(r, ['b_one'])
  walk(r, ['paid'])
  expect(nodeOf(r)).toBe('c_pay')
  r.choose(a)
  walk(r, ['h_pay', 'dome'])
  expect(nodeOf(r)).toBe('c_seat')
  r.choose(a)
  walk(r, ['dark', 'k_hello', 'k_triangle'])
  expect(nodeOf(r)).toBe('c_whisper')
  if (whisper === 'slip') {
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_shh'])
    expect(nodeOf(r)).toBe('c_whisper_again')
    r.choose(a)
  } else r.choose(whisper)
  walk(r, ['h_wow', 'k_tanabata', 'k_rain', 'h_once'])
  expect(nodeOf(r)).toBe('c_once')
  r.choose(a)
  walk(r, ['h_reply', 'morning', 'exit', 'h_sky', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({ partner: 1 })
  for (const g of ['g-mieru-kikoeru', 'g-tara-ta']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day181-planetarium-haruto playthrough', () => {
  it.each([
    ['大人二枚、お願いします', false, 0, 0],
    ['二枚ください', false, 1, 2],
    ['大人二人です', false, 0, 'slip'],
    ['大人一枚お願いします', true, 1, 'slip'],
  ] as const)('typed %s, choices %s, whisper %s: partner +1, no flags, repeats taught', (answer, one, a, whisper) => {
    play(answer, one, a, whisper)
  })

  it('f-m only, on the station slot away at the planetarium at 昼, before the review', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const day = parseDayYaml(readFileSync('content/days/day181.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day181-planetarium-haruto')
    expect(day.slots[i]).toEqual({ quest: 'day181-planetarium-haruto', location: 'station', away: 'planetarium', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })

  it('the slip: only saying it out loud has an etiquette note; the retry offers two', () => {
    const opts = choiceOf('c_whisper').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.text.raw).toContain('知ってる')
    expect(choiceOf('c_whisper_again').options).toHaveLength(2)
  })

  it('programme, price and facts: 一時半, 大人五百円, 七夕 from Tatoeba, the umbrella with the sky inside', () => {
    expect(lineOf('poster').text.raw).toMatch(/夏の星座と七夕.*一時半.*大人　五百円/)
    expect(lineOf('paid').text.raw).toContain('千円')
    expect(parseQuestYaml(SRC).nodes.k_tanabata).toMatchObject({ source: 'tatoeba:1018194' })
    expect(lineOf('k_triangle').text.raw).toMatch(/ベガ.*アルタイル.*デネブ/)
    expect(lineOf('h_sky').text.raw).toMatch(/紺色の傘.*空/)
  })

  it('repeats on base lines with no variants', () => {
    const src = parseQuestYaml(SRC)
    for (const [id, g] of [
      ['h_rain', 'g-mieru-kikoeru'],
      ['dark', 'g-mieru-kikoeru'],
      ['k_triangle', 'g-mieru-kikoeru'],
      ['exit', 'g-tara-ta'],
    ] as const) {
      const n = src.nodes[id]
      expect(n && 'variants' in n && n.variants, id).toBeFalsy()
      expect(lineOf(id).teachIds).toContain(`grammar:${g}`)
    }
  })

  it('meets the authoring minimums', () => {
    const nodes = Object.values(q.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
