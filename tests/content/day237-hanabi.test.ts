// Scripted playthrough of the real day237-hanabi quest (content/quests/day237/hanabi.yaml) with QuestRunner. Day 237,
// 夜 at the 花火大会 (Sat 24 July; station slot away riverside; all profiles): 六時半 at the 東口; f-m with ハルト (he
// sees the 浴衣 for the first time: yukata_pattern), others with 藤井さん and 美和さん. The top of the 土手 by the big
// 桜 is packed (何も見えない); they move toward the 橋. Typed: ラムネ (二本 f-m, 三本 others). 七時半, 八千発. Holding
// the phone up high is the slip. f-m: his hand, 来年も (partner +1). Targets g-de-ga-arimasu, g-yori-hou-ga,
// g-gimonshi-mo-nai on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day237/hanabi.yaml', 'utf8')
const TARGETS = ['g-de-ga-arimasu', 'g-yori-hou-ga', 'g-gimonshi-mo-nai']
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 237,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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

const REACT: Record<string, string> = { nadeshiko: 'h_nade', hanabi: 'h_hanabi' }

const play = (q: CompiledQuest, fm: boolean, pattern: string | undefined, a: 0 | 1, photo: 1 | 2 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh(pattern ? { yukata_pattern: pattern } : {}))
  walk(r, ['open', 'meet'])
  expect(nodeOf(r)).toBe('c_greet')
  r.choose(a)
  if (fm) walk(r, [(pattern && REACT[pattern]) || 'h_plain'])
  walk(r, ['walk', 'dote', 'nothing', 'move'])
  expect(nodeOf(r)).toBe('c_move')
  r.choose(a)
  walk(r, ['crowd', 'spot', 'yatai'])
  expect(nodeOf(r)).toBe('q_ramune')
  expect(r.submit(fm ? 'ラムネを三本ください' : 'ラムネを二本ください')).toEqual({ correct: false })
  expect(r.submit('ラムネください')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['yatai_pay', 'first'])
  expect(nodeOf(r)).toBe('c_photo')
  if (photo === 'slip') {
    r.choose(0)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_photo_again')
    r.choose(a)
  } else r.choose(photo)
  walk(r, ['talk'])
  expect(nodeOf(r)).toBe('c_talk')
  r.choose(a)
  walk(r, ['finale', 'back'])
  expect(nodeOf(r)).toBe('c_back')
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day237-hanabi playthrough', () => {
  it.each([
    [0, 1, 0],
    [1, 2, 1],
    [0, 'slip', 2],
    [1, 'slip', 3],
  ] as const)('choice %s, photo %s: targets taught; f-m partner +1 and the pattern reaction', (a, photo, t) => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    const two = ['ラムネを二本ください', '二本', '二つください', '2本ください'][t] as string
    const three = ['ラムネを三本ください', '三本', '三つください', '3本ください'][t] as string
    for (const p of ['nadeshiko', 'hanabi', undefined]) {
      const r = play(fm, true, p, a, photo, two)
      expect(r.state.flags).toEqual(p ? { yukata_pattern: p } : {})
      expect(r.state.relationships).toEqual({ partner: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
    for (const [q, p] of [
      [ff, 'nadeshiko'],
      [mf, 'shima'],
      [mm, 'muji'],
    ] as const) {
      const r = play(q, false, p, a, photo, three)
      expect(r.state.flags).toEqual({ yukata_pattern: p })
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees', () => {
    const where: Record<string, string[]> = {
      'g-de-ga-arimasu': ['walk'],
      'g-gimonshi-mo-nai': ['nothing'],
      'g-yori-hou-ga': ['move', 'back'],
    }
    const [fm, ff] = all as [CompiledQuest, CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          if (g !== 'g-yori-hou-ga') expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'walk')).toContain('河川敷で花火大会がある')
    expect(textOf(fm, 'nothing')).toContain('何も見えない')
    for (const q of [fm, ff]) {
      expect(textOf(q, 'move')).toContain('見るより')
      expect(textOf(q, 'back')).toContain('向かうより')
    }
  })

  it('the 花火 facts: 六時半 at 東口, the 桜 by the second 橋, 七時半, 八千発', () => {
    for (const q of all) {
      expect(textOf(q, 'open')).toContain('六時半、駅の東口')
      expect(textOf(q, 'dote')).toContain('二本目の橋')
      expect(textOf(q, 'dote')).toContain('桜')
      expect(textOf(q, 'first')).toContain('七時半')
      expect(textOf(q, 'first')).toContain('八千発')
      expect(textOf(q, 'finale')).toContain('八時半')
    }
  })

  it('f-m with ハルト; others with 藤井さん and 美和さん', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    expect(fm.nodes.meet && 'speaker' in fm.nodes.meet ? fm.nodes.meet.speaker : '').toBe('partner')
    expect(textOf(fm, 'crowd')).toContain('手を取った')
    expect(textOf(fm, 'talk')).toContain('来年も')
    for (const q of [ff, mf, mm]) {
      expect(textOf(q, 'open')).toContain('藤井さん')
      expect(textOf(q, 'meet')).toContain('美和さん')
      expect(textOf(q, 'talk')).toContain('肩車')
      expect(textOf(q, 'close')).toContain('三人で')
      for (const id of ['open', 'meet', 'move', 'crowd', 'yatai', 'talk', 'back', 'close']) expect(textOf(q, id)).not.toContain('ハルト')
      expect(choiceOf(q, 'c_greet').options.every((o) => o.next === 'walk')).toBe(true)
    }
    expect(choiceOf(fm, 'c_greet').options.every((o) => o.next === 'b_nade')).toBe(true)
  })

  it('slip: the phone held high gets a note, then only the remaining ways', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_photo').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[0]?.text.raw).toContain('頭の上')
    expect(choiceOf(fm, 'c_photo_again').options).toHaveLength(2)
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day237.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day237.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day237-hanabi', location: 'station', away: 'riverside', time: '夜' })
  })
})
