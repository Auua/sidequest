// Scripted playthrough of the real day85-farewell-organiser quest (content/quests/day85/farewell-organiser.yaml).
// Day 85, 昼 at the office (Mon 22 Feb, all profiles): 部長 asks her to be 幹事 of 田中先輩's 送別会; with 中村さん she
// picks Fri 5 Mar 19:00, まるや's 個室, thirteen people, 会費 ¥5,000; とか〜とか, それとも; ないことにする review.
// Grumbling 面倒だなあ to 部長 is the slip. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day85/farewell-organiser.yaml', 'utf8')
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

const play = (acceptPick: number, shopPick: number, invite: string, tanakaPick: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'bucho_ask'])
  r.choose(acceptPick)
  walk(r, ['bucho_help', 'nakamura_hi', 'calendar'])
  expect(r.submit('三月五日の金曜日はどうですか')).toEqual({ correct: true })
  walk(r, ['nakamura_shop'])
  r.choose(shopPick)
  walk(r, [...(shopPick === 1 ? ['shop_nice'] : []), 'maruya', 'invite_think'])
  expect(r.submit(invite)).toEqual({ correct: true })
  const via = nodeOf(r)
  walk(r, [via!, 'nakamura_count', 'nakamura_gift', 'secret', 'tanaka_back'])
  r.choose(tanakaPick)
  walk(r, ['tanaka_reply', 'close'])
  expect(r.view().kind).toBe('end')
  return { r, via }
}

describe('day85-farewell-organiser playthrough', () => {
  it('main path: まるや, それとも question, both targets and the review taught, no flags', () => {
    const { r, via } = play(0, 0, '開発部だけにしますか、それとも、西村さんも呼びますか', 0)
    expect(via).toBe('nakamura_yes')
    expect(r.state.flags).toEqual({})
    for (const g of ['g-toka-toka', 'g-soretomo', 'g-koto-ni-suru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    expect(r.state.taughtToday).toContain('word:幹事')
    expect(r.state.taughtToday).toContain('word:名刺入れ')
  })

  it('the nicer place first, then "just 開発部" branches to nakamura_only; now thirteen at まるや', () => {
    const { r, via } = play(1, 1, '開発部だけにしましょうか', 1)
    expect(via).toBe('nakamura_only')
    expect(r.state.taughtToday).toContain('grammar:g-soretomo')
    expect(lineOf('nakamura_count').text.raw).toContain('十三人')
  })

  it('slip: grumbling to 部長 gets a note, then only the two good answers', () => {
    expect(choiceOf('accept').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('accept')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('accept_again')
    const again = choiceOf('accept_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('面倒'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('accept_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('bucho_help')
    }
  })

  it.each(['五日はどうですか', '来週の金曜日にしませんか', '3月5日にしましょう', '五日がいいと思います'])('date_q accepts %s', (a) => {
    expect(start('date_q').submit(a)).toEqual({ correct: true })
  })
  it.each(['二十六日はどうですか', '十二日はどうですか', 'はい', '金曜日'])('date_q rejects %s', (a) => {
    expect(start('date_q').submit(a)).toEqual({ correct: false })
  })
  it.each(['はい', '開発部', '西村さん', '西村さんを呼びます'])('invite_q rejects %s', (a) => {
    expect(start('invite_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts: 五日 七時, まるやの個室, 会費五千円, 千円ずつ, the gift kept secret, 定休日', () => {
    expect(lineOf('calendar').style).toBe('document')
    expect(lineOf('nakamura_shop').text.raw).toContain('三月五日の金曜日、七時から')
    expect(lineOf('maruya').text.raw).toContain('会費は五千円')
    expect(lineOf('nakamura_gift').text.raw).toContain('一人千円ずつ')
    expect(lineOf('secret').text.raw).toContain('言わないことにしましょう')
    expect(lineOf('close').text.raw).toContain('定休日')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day85-farewell-organiser')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day85.yaml: the office slot comes first, 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day85.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day85-farewell-organiser', location: 'office', time: '昼' })
  })
})
