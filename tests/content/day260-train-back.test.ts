// Scripted playthrough of the real day260-train-back quest (content/quests/day260/train-back.yaml) with QuestRunner. Day
// 260, 昼→夕方 (Mon 16 August; all profiles): the station shop (three boxes of おせんべい, typed), 父's 二キロ of rice for
// 佐藤さん, 父 and 母 at the 改札, the Uターン crowd, 九号車 三番Ｄ (aisle, canon 226), the rice bag in the aisle is the
// slip; f-m: ハルト's LINE (Saturday, the sea). Targets g-fukugou-doushi, g-nagara-gyakusetsu on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day260/train-back.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 260,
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean, answer: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['shop', 'memo', 'senbei', 'mama_count'])
  expect(nodeOf(r)).toBe('count_q')
  expect(r.submit('二つ')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['mama_rice', 'chichi_rice', 'mama_knowing'])
  expect(nodeOf(r)).toBe('c_rice')
  r.choose(a)
  walk(r, ['gate', 'chichi_forgot', 'mama_bye'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['board', 'seat'])
  expect(nodeOf(r)).toBe('c_bags')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['bags_slip'])
    expect(nodeOf(r)).toBe('bags_again')
  }
  r.choose(a)
  walk(r, ['settled', 'phone'])
  expect(nodeOf(r)).toBe('c_phone')
  r.choose(a)
  walk(r, ['sky', 'arrive', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day260-train-back playthrough', () => {
  it.each([
    [0, false, '三つ'],
    [1, true, '全部で三つ'],
    [0, true, '大きいのを一つと、小さいのを二つ'],
    [1, false, 'うん、三箱'],
  ] as const)('choice %s, slip %s, typed %s: both targets taught, no flags set', (a, slip, answer) => {
    for (const q of all) {
      const r = play(q, a, slip, answer)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-fukugou-doushi')
      expect(r.state.taughtToday).toContain('grammar:g-nagara-gyakusetsu')
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    for (const q of all) {
      for (const id of ['chichi_forgot', 'sky', 'close']) {
        expect(teachIds(q, id)).toContain('grammar:g-fukugou-doushi')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
      for (const id of ['mama_knowing', 'seat']) {
        expect(teachIds(q, id)).toContain('grammar:g-nagara-gyakusetsu')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
    }
    expect(textOf(fm, 'chichi_forgot')).toContain('言い忘れていました')
    expect(textOf(fm, 'sky')).toContain('赤くなり始めた')
    expect(textOf(fm, 'close')).toContain('歩き出す')
    expect(textOf(fm, 'mama_knowing')).toContain('わかっていながら')
    expect(textOf(fm, 'seat')).toContain('していながらも')
  })

  it('canon: 十五時二十分 → 十八時三十分, 九号車 三番Ｄ (aisle, canon 226), three boxes, 二キロ of rice; 父 polite; no brands', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'seat')).toContain('九号車の三番Ｄ')
    expect(textOf(fm, 'seat')).toContain('通路側')
    expect(textOf(fm, 'settled')).toContain('十五時二十分')
    expect(textOf(fm, 'arrive')).toContain('十八時三十分')
    expect(textOf(fm, 'close')).toContain('七時ごろ')
    expect(textOf(fm, 'mama_rice')).toContain('三つね')
    expect(textOf(fm, 'chichi_rice')).toContain('二キロ')
    for (const id of ['chichi_rice', 'chichi_forgot']) expect(textOf(fm, id)).toMatch(/ます|です|ください/)
    expect(textOf(fm, 'board')).toContain('Uターンラッシュ')
  })

  it('f-m: ハルト LINEs about Saturday and the sea; the other profiles never see him', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    expect(textOf(fm, 'phone')).toContain('かもめ浜')
    expect(textOf(fm, 'phone')).toContain('土曜日')
    for (const q of [ff, mf, mm]) {
      for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toMatch(/ハルト|かもめ浜|海/)
      expect(textOf(q, 'phone')).toContain('カレンダー')
    }
  })

  it('typed: other counts and a bare はい are wrong', () => {
    const q = all[0] as CompiledQuest
    for (const bad of ['二つ', '四つ', 'はい', '大きいの一つ']) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['shop', 'memo', 'senbei', 'mama_count'])
      expect(r.submit(bad), bad).toEqual({ correct: false })
    }
  })

  it('slip: the rice bag in the aisle gets a note, then only the two good options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_bags').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('通路に置いておく')
    expect(choiceOf(fm, 'bags_again').options.map((o) => o.next)).toEqual(['settled', 'settled'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day260.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day260.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day260-train-back', location: 'away', away: 'shinkansen', time: '夕方' })
  })
})
