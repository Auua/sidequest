// Scripted playthrough of the real day265-beach quest (content/quests/day265/beach.yaml) with QuestRunner. Day 265, 昼
// at かもめ浜 (Sat 21 August; station slot away beach; all profiles): f-m with ハルト (his mother's 梅干し, handed over at
// the station this morning), others with 藤井さん and 美和さん. The parasols are all out (ところが); the rules board;
// typed: swimming until 五時. Swimming outside the flags is the slip. クラゲ; 焼きそば (お祭りっぽい); the parasol comes
// back after noon. Targets g-tokoroga, g-ppoi on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day265/beach.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 265,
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

const play = (q: CompiledQuest, a: 0 | 1, swim: 1 | 2 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'morning'])
  expect(nodeOf(r)).toBe('c_morning')
  r.choose(a)
  walk(r, ['beach', 'plan', 'uminoie'])
  expect(nodeOf(r)).toBe('c_uminoie')
  r.choose(a)
  walk(r, ['board'])
  expect(nodeOf(r)).toBe('q_hours')
  expect(r.submit('九時まで')).toEqual({ correct: false })
  expect(r.submit('四時までです')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['hours_ok', 'sand', 'sea'])
  expect(nodeOf(r)).toBe('c_swim')
  if (swim === 'slip') {
    r.choose(0)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['whistle'])
    expect(nodeOf(r)).toBe('c_swim_again')
    r.choose(a)
  } else r.choose(swim)
  walk(r, ['lifeguard', 'swim', 'lunch'])
  expect(nodeOf(r)).toBe('c_kakigori')
  r.choose(a)
  walk(r, ['parasol', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day265-beach playthrough', () => {
  it.each([
    [0, 1, '五時までです'],
    [1, 2, '午後五時まで'],
    [0, 'slip', '5時まで'],
    [1, 'slip', '十七時までです'],
  ] as const)('choice %s, swim %s, typed %s: every profile reaches the end with both targets', (a, swim, typed) => {
    for (const q of all) {
      const r = play(q, a, swim, typed)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-tokoroga', 'g-ppoi']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('f-m accepts the casual reply to ハルト', () => {
    const r = play(all[0] as CompiledQuest, 0, 1, '五時までだって')
    expect(r.view().kind).toBe('end')
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    for (const q of all) {
      expect(teachIds(q, 'plan')).toContain('grammar:g-tokoroga')
      expect(teachIds(q, 'sea')).toContain('grammar:g-ppoi')
      expect(teachIds(q, 'lunch')).toContain('grammar:g-ppoi')
      for (const id of ['plan', 'sea']) expect(textOf(q, id)).toBe(textOf(fm, id))
      expect(textOf(q, 'lunch')).toContain('お祭りっぽい')
    }
    expect(textOf(fm, 'plan')).toContain('つもりだった。ところが、')
    expect(textOf(fm, 'sea')).toContain('緑っぽくて')
  })

  it('the beach facts: 八時半, about an hour, 九時〜五時, the flags, クラゲ, the season ends 二十二日', () => {
    for (const q of all) {
      expect(textOf(q, 'open')).toContain('八時半')
      expect(textOf(q, 'open')).toContain('電車で一時間')
      expect(textOf(q, 'board')).toContain('午前九時〜午後五時')
      expect(textOf(q, 'board')).toContain('旗と旗の間')
      expect(textOf(q, 'board')).toContain('クラゲ')
      expect(textOf(q, 'board')).toContain('八月二十二日（日）まで')
      expect(textOf(q, 'swim')).toContain('クラゲは、一度も見なかった')
    }
  })

  it('f-m with ハルト and the 梅干し; others with 藤井さん and 美和さん', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    expect(textOf(fm, 'open')).toContain('梅干し')
    expect(textOf(fm, 'close')).toContain('びん')
    for (const q of [ff, mf, mm]) {
      expect(textOf(q, 'open')).toContain('藤井さんと美和さん')
      expect(textOf(q, 'morning')).toContain('過去問の前半')
      for (const id of ['open', 'morning', 'c_morning', 'q_hours', 'hours_ok', 'lunch', 'close']) {
        expect(textOf(q, id)).not.toContain('ハルト')
        expect(textOf(q, id)).not.toContain('梅干し')
      }
      expect(choiceOf(q, 'c_swim_again').options.every((o) => !o.text.raw.includes('ハルト'))).toBe(true)
    }
  })

  it('slip: swimming outside the flags gets a note, then only the remaining ways', () => {
    for (const q of all) {
      const opts = choiceOf(q, 'c_swim').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[0]?.text.raw).toContain('旗の外')
      expect(opts[0]?.next).toBe('whistle')
      expect(choiceOf(q, 'c_swim_again').options).toHaveLength(2)
    }
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day265.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day265.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day265-beach', location: 'station', away: 'beach', time: '昼' })
  })
})
