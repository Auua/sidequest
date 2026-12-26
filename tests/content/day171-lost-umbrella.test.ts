// Scripted playthrough of the real day171-lost-umbrella quest (content/quests/day171/lost-umbrella.yaml) with
// QuestRunner. Day 171, 夕方 at the station's 忘れ物センター (Wed 19 May; all profiles): the navy umbrella left on the
// 八時半 train (typed), third car (typed); the line's search finds it at the terminus 日向台 (ひなただい); it is sent to
// the town station for tomorrow. The slip: asking to look through the shelf herself. Targets g-to-yomimasu,
// g-kawari-ni and g-atta on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day171/lost-umbrella.yaml', 'utf8')
const TARGETS = ['g-to-yomimasu', 'g-kawari-ni', 'g-atta']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 171,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  mm = await compileFixture(SRC, 'm-m')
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

const play = (q: CompiledQuest, a: 0 | 1, tell: 0 | 1 | 'slip', time: string, car: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'morning', 'umbrella', 'shelf', 'staff_hi'])
  expect(nodeOf(r)).toBe('c_tell')
  if (tell === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_tell_again')
    r.choose(a)
  } else r.choose(tell)
  walk(r, ['staff_when'])
  expect(nodeOf(r)).toBe('time_q')
  expect(r.submit('八時です')).toEqual({ correct: false })
  expect(r.submit('九時です')).toEqual({ correct: false })
  expect(r.submit(time)).toEqual({ correct: true })
  walk(r, ['staff_car'])
  expect(nodeOf(r)).toBe('car_q')
  expect(r.submit('二両目です')).toEqual({ correct: false })
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(car)).toEqual({ correct: true })
  walk(r, ['staff_look'])
  expect(nodeOf(r)).toBe('c_look')
  r.choose(a)
  walk(r, ['staff_search', 'screen'])
  expect(nodeOf(r)).toBe('c_read')
  r.choose(a)
  walk(r, ['staff_read', 'photos', 'atta', 'staff_found', 'staff_send'])
  expect(nodeOf(r)).toBe('c_send')
  r.choose(a)
  walk(r, ['id', 'card', 'form', 'staff_tip'])
  expect(nodeOf(r)).toBe('c_thanks')
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day171-lost-umbrella playthrough', () => {
  it.each([
    [0, 0, '八時半です', '前から三両目です'],
    [1, 1, '8時半の電車です', '三両目'],
    [0, 'slip', '今朝の八時半ごろの電車に乗りました', '三号車です'],
    [1, 'slip', '朝の八時半', 'たしか三両目でした'],
  ] as const)('choices %s, tell %s, typed %s / %s: all targets taught, no flags', (a, tell, time, car) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, tell, time, car)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees; the quest has no variants and no profile limit', () => {
    const where: Record<string, string[]> = {
      'g-to-yomimasu': ['staff_read', 'close'],
      'g-kawari-ni': ['umbrella', 'staff_send'],
      'g-atta': ['atta', 'card'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
    expect(SRC).not.toMatch(/^profiles:/m)
  })

  it('slip: asking to search the shelf herself gets a note, then only the two plain reports', () => {
    const opts = choiceOf(fm, 'c_tell').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_tell_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
