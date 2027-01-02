// Scripted playthrough of the real day257-train quest (content/quests/day257/train.yaml) with QuestRunner. Day 257, 朝
// (Fri 13 August; all profiles): the お盆 新幹線 home, 九時十二分発, 七号車 十二番Ｃ (aisle), people standing in the aisle;
// 母's LINE (おばあちゃん、朝から会いたがってるわよ; which car? typed); answering 母's call in the seat is the slip; f-m:
// ハルト's LINE on the way to 若葉台; 十二時二十二分, 父 at the 改札. Targets g-tagaru, g-ta-noun on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day257/train.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 257,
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
  walk(r, ['platform', 'board', 'bags', 'seat', 'aisle', 'neighbours', 'boy_mother'])
  expect(nodeOf(r)).toBe('c_boy')
  r.choose(a)
  walk(r, ['mama_line'])
  expect(nodeOf(r)).toBe('seat_q')
  expect(r.submit('八号車')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['mama_ok', 'mama_call'])
  expect(nodeOf(r)).toBe('c_call')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['call_slip'])
    expect(nodeOf(r)).toBe('call_again')
  }
  r.choose(a)
  walk(r, ['obaachan_line', 'thought'])
  expect(nodeOf(r)).toBe('c_thought')
  r.choose(a)
  walk(r, ['cold', 'fields', 'announce', 'arrive', 'chichi'])
  expect(nodeOf(r)).toBe('c_greet')
  r.choose(a)
  walk(r, ['chichi_obaachan', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day257-train playthrough', () => {
  it.each([
    [0, false, '七号車だよ'],
    [1, true, '乗れたよ。七号車の十二番Ｃ'],
    [0, true, '7号車12番C'],
    [1, false, '十二番C'],
  ] as const)('choice %s, slip %s, typed %s: both targets taught, no flags set', (a, slip, answer) => {
    for (const q of all) {
      const r = play(q, a, slip, answer)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-tagaru')
      expect(r.state.taughtToday).toContain('grammar:g-ta-noun')
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    for (const q of all) {
      for (const id of ['boy_mother', 'mama_line', 'mama_call', 'chichi_obaachan']) {
        expect(teachIds(q, id)).toContain('grammar:g-tagaru')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
      for (const id of ['bags', 'seat', 'cold']) {
        expect(teachIds(q, id)).toContain('grammar:g-ta-noun')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
    }
    expect(textOf(fm, 'mama_line')).toContain('会いたがってる')
    expect(textOf(fm, 'boy_mother')).toContain('乗りたがってて')
    expect(textOf(fm, 'chichi_obaachan')).toContain('来たがっていた')
    expect(textOf(fm, 'bags')).toContain('商店街で買った手ぬぐい')
    expect(textOf(fm, 'seat')).toContain('取った席')
    expect(textOf(fm, 'cold')).toContain('持ってきたカーディガン')
  })

  it('the trip matches canon 226: 九時十二分, 七号車 十二番Ｃ (aisle), 十二時二十二分; 父 polite at the 改札', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'seat')).toContain('九時十二分')
    expect(textOf(fm, 'seat')).toContain('七号車の十二番Ｃ')
    expect(textOf(fm, 'seat')).toContain('通路側')
    expect(textOf(fm, 'arrive')).toContain('十二時二十二分')
    expect(textOf(fm, 'chichi')).toContain('お帰りなさい')
    expect(textOf(fm, 'chichi_obaachan')).toContain('います')
  })

  it('f-m: ハルト LINEs on the way to 若葉台; the other profiles never see him', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    expect(textOf(fm, 'thought')).toContain('若葉台')
    for (const q of [ff, mf, mm]) {
      expect(textOf(q, 'thought')).not.toContain('若葉台')
      expect(choiceOf(q, 'c_thought').options.map((o) => o.text.raw).join()).not.toContain('お母さんの手伝い')
    }
  })

  it('typed: the car or the seat; other cars and the return seat are wrong', () => {
    const q = all[0] as CompiledQuest
    for (const bad of ['九号車の三番Ｄ', '十二号車', 'はい', '乗れたよ']) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['platform', 'board', 'bags', 'seat', 'aisle', 'neighbours', 'boy_mother'])
      r.choose(0)
      walk(r, ['mama_line'])
      expect(r.submit(bad), bad).toEqual({ correct: false })
    }
  })

  it('slip: answering in the seat gets a note, then only the two good options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_call').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('電話に出る')
    expect(choiceOf(fm, 'call_again').options.map((o) => o.next)).toEqual(['obaachan_line', 'obaachan_line'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day257.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day257.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day257-train', location: 'station', away: 'shinkansen', time: '朝' })
  })
})
