// Scripted playthrough of the real day238-photos quest (content/quests/day238/photos.yaml) with QuestRunner. Day 238,
// 昼 at home (Sun 25 July; all profiles; phone): last night's 花火 photos — f-m from ハルト, others from 藤井さん. The
// sender apologises for sending so many; agreeing they're too many is the slip. A blurry one (たぶん the finale; きっと a
// shaking hand / f-m one-handed). The best photo; fujii +1 (others) | partner +1 (f-m). Targets g-te-sumimasen and
// g-kitto-tabun on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day238/photos.yaml', 'utf8')
const TARGETS = ['g-te-sumimasen', 'g-kitto-tabun']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 238,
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
const speakerOf = (q: CompiledQuest, id: string): string | undefined => {
  const n = q.nodes[id]
  return n && 'speaker' in n ? n.speaker : undefined
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, reply: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'hi', 'photos', 'sorry'])
  expect(nodeOf(r)).toBe('c_sorry')
  if (reply === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_sorry_again')
    r.choose(a)
  } else r.choose(reply)
  walk(r, ['blurry'])
  expect(nodeOf(r)).toBe('c_ask')
  r.choose(a)
  walk(r, ['blur_reply', 'best'])
  expect(nodeOf(r)).toBe('c_best')
  r.choose(a)
  walk(r, ['best_reply', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day238-photos playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choice %s, reply %s: targets taught; partner +1 (f-m) or fujii +1', (a, reply) => {
    for (const [i, q] of all.entries()) {
      const r = play(q, a, reply)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual(i === 0 ? { partner: 1 } : { fujii: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees', () => {
    const [fm, ff] = all as [CompiledQuest, CompiledQuest]
    for (const q of all) {
      expect(teachIds(q, 'sorry')).toContain('grammar:g-te-sumimasen')
      expect(teachIds(q, 'blurry')).toContain('grammar:g-kitto-tabun')
      expect(teachIds(q, 'blur_reply')).toContain('grammar:g-kitto-tabun')
      expect(textOf(q, 'blurry')).toBe(textOf(fm, 'blurry'))
    }
    expect(textOf(fm, 'sorry')).toContain('送ってごめん')
    expect(textOf(ff, 'sorry')).toContain('送ってしまって、すみません')
    expect(textOf(fm, 'blurry')).toContain('たぶん')
    expect(textOf(fm, 'blur_reply')).toContain('きっと')
    expect(textOf(ff, 'blur_reply')).toContain('きっと')
  })

  it('f-m: ハルト; others: 藤井さん (and the photo of the three)', () => {
    const [fm, ...others] = all as [CompiledQuest, ...CompiledQuest[]]
    for (const id of ['hi', 'sorry', 'slip_reply', 'blur_reply', 'best_reply']) {
      expect(speakerOf(fm, id)).toBe('partner')
      for (const q of others) expect(speakerOf(q, id)).toBe('fujii')
    }
    expect(textOf(fm, 'best')).toContain('二人で')
    for (const q of others) expect(textOf(q, 'best')).toContain('三人で')
    for (const q of all) expect(textOf(q, 'close')).toContain('佐藤さん')
  })

  it('slip: agreeing they are too many gets a note, then only warm replies', () => {
    for (const q of all) {
      const opts = choiceOf(q, 'c_sorry').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('多すぎ')
      expect(choiceOf(q, 'c_sorry_again').options).toHaveLength(2)
    }
  })

  it('all profiles, phone, unreviewed or ai-checked, authoring minimums; day238.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day238.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day238-photos', location: 'home', time: '昼' })
  })
})
