// Scripted playthrough of the real day243-lin-farewell quest (content/quests/day243/lin-farewell.yaml) with QuestRunner.
// Day 243, 夕方 at the office (Fri 30 July; all profiles): 林さん's last day. The farewell at 五時: 部長's thanks, the
// 寄せ書き and the 扇子; 皆さんのおかげで; 一番大事な時間だった、と言ってもいい; 中村さん's 違うよね; the player's
// memory of 朝会 in her notebook; パイナップルケーキ from 台中 (asking the price is the slip); she wants to work in
// Japan; the card back to 総務; 加油. Targets g-okage-de, g-to-ittemo-ii, g-yo-ne on all-profile nodes with no variants.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day243/lin-farewell.yaml', 'utf8')
const TARGETS = ['g-okage-de', 'g-to-ittemo-ii', 'g-yo-ne']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 243,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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

const play = (q: CompiledQuest, a: 0 | 1, cake: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'buchou_thanks', 'buchou_team', 'buchou_gift', 'lin_open', 'n_fan', 'lin_okage', 'lin_ittemo'])
  expect(nodeOf(r)).toBe('c_reply')
  r.choose(a)
  walk(r, ['takahashi_okage', 'nakamura_face', 'me_memory', 'lin_note', 'lin_cake', 'fujii_cake'])
  expect(nodeOf(r)).toBe('c_cake')
  if (cake === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['lin_slip'])
    expect(nodeOf(r)).toBe('c_cake_again')
    r.choose(a)
  } else r.choose(cake)
  walk(r, ['lin_thanks', 'suzuki_future', 'lin_future', 'buchou_future'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['lin_card', 'fujii_jiayou', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day243-lin-farewell playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, cake %s: targets taught, no flags', (a, cake) => {
    for (const q of all) {
      const r = play(q, a, cake)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, with the same text in every profile', () => {
    const where: Record<string, string[]> = {
      'g-okage-de': ['lin_okage', 'takahashi_okage'],
      'g-to-ittemo-ii': ['buchou_team', 'lin_ittemo'],
      'g-yo-ne': ['nakamura_face', 'me_memory'],
    }
    const [fm] = all as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'lin_okage')).toContain('皆さんのおかげで')
    expect(textOf(fm, 'takahashi_okage')).toContain('林さんのおかげで')
    expect(textOf(fm, 'buchou_team')).toContain('と言ってもいい')
    expect(textOf(fm, 'lin_ittemo')).toContain('一番大事な時間だった、と言ってもいい')
    expect(textOf(fm, 'nakamura_face')).toContain('違うよね')
    expect(textOf(fm, 'me_memory')).toContain('ましたよね')
  })

  it('the farewell facts: 五時, the 寄せ書き and 扇子, work in Japan, the card back to 総務, 加油', () => {
    const q = all[0] as CompiledQuest
    expect(textOf(q, 'open')).toContain('五時')
    expect(textOf(q, 'open')).toContain('最後の日')
    expect(textOf(q, 'buchou_gift')).toContain('寄せ書きと、扇子')
    expect(textOf(q, 'lin_future')).toContain('日本で働きたい')
    expect(textOf(q, 'buchou_future')).toContain('いつでも連絡して')
    expect(textOf(q, 'lin_card')).toContain('総務に返して')
    expect(textOf(q, 'fujii_jiayou')).toContain('加油')
  })

  it('slip: asking the price gets a note, then two plain answers', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_cake').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_cake_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day243.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day243.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day243-lin-farewell', location: 'office', time: '夕方' })
  })
})
