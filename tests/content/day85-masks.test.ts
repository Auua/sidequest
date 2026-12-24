// Scripted playthrough of the real day85-masks quest (content/quests/day85/masks.yaml) with QuestRunner.
// Day 85, 夕方 at the 薬局 (Mon 22 Feb, all profiles): masks and eye drops at the pollen peak; はもちろん;
// なければなりません review. Waiting right behind the customer at the counter is the slip. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day85/masks.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 85,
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (queuePick: number, maskPick: number, pills: string, bagPick: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'need'])
  r.choose(queuePick)
  walk(r, ['corner', 'mask_staff'])
  r.choose(maskPick)
  expect(r.submit('前と同じかゆみ止めの目薬をください')).toEqual({ correct: true })
  walk(r, ['pharm_techou'])
  expect(r.submit(pills)).toEqual({ correct: true })
  const via = nodeOf(r)
  walk(r, [via!])
  expect(r.submit('花粉が少ない日も、毎日飲まなければなりませんか')).toEqual({ correct: true })
  walk(r, ['pharm_daily', 'pharm_mask_tip'])
  r.choose(bagPick)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return { r, via }
}

describe('day85-masks playthrough', () => {
  it('tablets left: pills_ok; はもちろん and なければなりません taught; no flags', () => {
    const { r, via } = play(0, 0, 'まだ一週間分ぐらいあります', 0)
    expect(via).toBe('pills_ok')
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-wa-mochiron')
    expect(r.state.taughtToday).toContain('grammar:g-nakereba-naranai')
    expect(r.state.taughtToday).toContain('word:ピーク')
  })

  it('tablets running out branches to pills_buy (a second box)', () => {
    const { via } = play(1, 1, 'もうすぐなくなるので、飲み薬もください', 1)
    expect(via).toBe('pills_buy')
    expect(lineOf('pills_buy').text.raw).toContain('一箱')
  })

  it('slip: waiting right behind the customer gets a note, then only the two good ways', () => {
    expect(choiceOf('queue').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('queue')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('queue_again')
    const again = choiceOf('queue_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('すぐ後ろ'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('queue_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('corner')
    }
  })

  it.each([
    ['pharm_hi', 'はい'], ['pharm_hi', '目薬'], ['pharm_hi', 'マスクをください'],
    ['pills_q', 'はい'], ['pills_q', '目薬です'],
    ['daily_q', 'はい'], ['daily_q', 'ありがとうございます'],
  ])('%s rejects %s', (node, a) => {
    expect(start(node).submit(a)).toEqual({ correct: false })
  })

  it('canon facts: the shelf, 二月五日 in the 手帳, the wire tip, 三月五日 in the close', () => {
    expect(lineOf('corner').style).toBe('document')
    expect(lineOf('corner').text.raw).toContain('三十枚入り　九百八十円')
    expect(lineOf('pharm_techou').text.raw).toContain('二月五日')
    expect(lineOf('pharm_mask_tip').text.raw).toContain('ワイヤー')
    expect(lineOf('need').text.raw).toContain('マスクはもちろん、目薬も')
    expect(lineOf('close').text.raw).toContain('三月五日の送別会')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day85-masks')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day85.yaml: the pharmacy slot comes second, 夕方', () => {
    const day = parseDayYaml(readFileSync('content/days/day85.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day85-masks', location: 'station', away: 'pharmacy', time: '夕方' })
  })
})
