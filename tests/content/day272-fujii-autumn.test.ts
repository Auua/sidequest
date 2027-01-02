// Scripted playthrough of the real day272-fujii-autumn quest (content/quests/day272/fujii-autumn.yaml). Day 272, 夜
// at home (Sat 28 August; f-f, m-f, m-m; f-m has day272-haruto-autumn): 藤井さん at the door with 梨 from 仙台 (一人じゃ、
// とても食べきれなくて); past paper 5's first half this morning; 七十一点が、まぐれだったような気がして; the exam in
// October, applied on Monday; 芋煮会なんて、こっちの人は知らない; 十五夜なんですって; her balcony and the お団子.
// "As good as passed" is the slip. Review of g-totemo-nai, g-you-na-ki-ga-suru, g-nanka-nante, g-n-datte. fujii +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day272/fujii-autumn.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 272,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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

beforeAll(async () => {
  for (const p of ['f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, paper: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_hi'])
  r.choose(a)
  walk(r, ['f_paper'])
  expect(nodeOf(r)).toBe('c_paper')
  if (paper === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['f_slip'])
    expect(nodeOf(r)).toBe('c_paper_again')
    r.choose(a)
  } else r.choose(paper)
  walk(r, ['f_exam', 'f_imoni'])
  r.choose(a)
  walk(r, ['f_moon', 'f_balcony'])
  expect(nodeOf(r)).toBe('c_moon')
  r.choose(a)
  walk(r, ['f_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day272-fujii-autumn playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, paper %s: fujii +1, all four review points, no flags', (a, paper) => {
    for (const q of quests) {
      const r = play(q, a, paper)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ fujii: 1 })
      for (const g of ['g-totemo-nai', 'g-you-na-ki-ga-suru', 'g-nanka-nante', 'g-n-datte'])
        expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('review points on their nodes, the same text in every profile', () => {
    const where: Record<string, string[]> = {
      'g-totemo-nai': ['f_hi'],
      'g-you-na-ki-ga-suru': ['f_paper', 'close'],
      'g-nanka-nante': ['f_imoni'],
      'g-n-datte': ['f_moon'],
    }
    const [ff] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    for (const q of quests) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).toBe(textOf(ff, id))
    expect(textOf(ff, 'f_hi')).toContain('とても食べきれなくて')
    expect(textOf(ff, 'f_paper')).toContain('まぐれだったような気がして')
    expect(textOf(ff, 'f_imoni')).toContain('芋煮会なんて')
    expect(textOf(ff, 'f_moon')).toContain('十五夜なんですって')
  })

  it('the facts: paper 5 first half today, 七十一点, the exam in October, applied on Monday, 十五日', () => {
    const [ff] = quests as [CompiledQuest]
    expect(textOf(ff, 'f_paper')).toContain('五回目の前半')
    expect(textOf(ff, 'f_paper')).toContain('七十一点')
    expect(textOf(ff, 'f_exam')).toContain('試験は、十月です')
    expect(textOf(ff, 'f_exam')).toContain('月曜日に、申し込み')
    expect(textOf(ff, 'f_moon')).toContain('来月の十五日')
    expect(textOf(ff, 'f_bye')).toContain('明日の朝、後半')
  })

  it('slip: "as good as passed" gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_paper').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('もう合格したようなもの')
    const again = choiceOf(q, 'c_paper_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('not f-m; unreviewed or ai-checked; authoring minimums; day272.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day272.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day272-fujii-autumn', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
